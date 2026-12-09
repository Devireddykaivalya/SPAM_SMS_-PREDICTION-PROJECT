"""Flask REST API for SMS SHIELD — Spam SMS Classifier."""

import csv
import io
import json
import os
import re
from datetime import datetime, timezone
from math import ceil
from typing import Any, Dict, Optional

import pandas as pd
from flask import Flask, Response, jsonify, request
from flask_cors import CORS

from analytics import get_combined_analytics
from config import (
    ACTIVE_DATASET_INFO_PATH,
    ANALYTICS_CACHE_PATH,
    APP_NAME,
    APP_VERSION,
    CORS_ORIGINS,
    DATABASE_PATH,
    DEFAULT_DATASET_CSV,
    MAX_MESSAGE_LENGTH,
    MAX_UPLOAD_SIZE_BYTES,
    METADATA_PATH,
    MODEL_PATH,
    STAGED_DATASET_CSV,
    STAGED_DATASET_INFO_PATH,
)
from database import (
    check_db_health,
    clear_predictions,
    get_all_predictions_for_export,
    get_prediction_stats,
    get_predictions,
    init_db,
    insert_prediction,
)
from evaluation import load_model_metadata
from predict import ModelManager
from train_model import load_csv_dataset, train_and_save_model


def _safe_load_json(path: str) -> Optional[Dict[str, Any]]:
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _sanitize_filename(filename: str) -> str:
    base = os.path.basename(filename or "upload.csv")
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", base)
    return cleaned or "upload.csv"


def create_app(test_config: Optional[Dict[str, Any]] = None) -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_SIZE_BYTES
    app.config["DATABASE_PATH"] = DATABASE_PATH
    app.config["MODEL_PATH"] = MODEL_PATH
    app.config["METADATA_PATH"] = METADATA_PATH
    app.config["ANALYTICS_CACHE_PATH"] = ANALYTICS_CACHE_PATH
    app.config["DEFAULT_DATASET_CSV"] = DEFAULT_DATASET_CSV
    app.config["ACTIVE_DATASET_INFO_PATH"] = ACTIVE_DATASET_INFO_PATH
    app.config["STAGED_DATASET_CSV"] = STAGED_DATASET_CSV
    app.config["STAGED_DATASET_INFO_PATH"] = STAGED_DATASET_INFO_PATH

    if test_config:
        app.config.update(test_config)

    CORS(app, resources={r"/api/*": {"origins": CORS_ORIGINS}})

    # Initialize SQLite database automatically
    init_db(app.config["DATABASE_PATH"])

    manager = ModelManager(
        model_path=app.config["MODEL_PATH"],
        metadata_path=app.config["METADATA_PATH"],
    )
    app.extensions["model_manager"] = manager

    @app.errorhandler(413)
    def handle_file_too_large(_error):
        return (
            jsonify(
                {
                    "error": f"Uploaded file exceeds the maximum allowed size of "
                    f"{MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB."
                }
            ),
            413,
        )

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(500)
    def handle_server_error(_error):
        return jsonify({"error": "An internal server error occurred."}), 500

    @app.route("/api/health", methods=["GET"])
    def health():
        model_status = manager.get_status()
        db_status = check_db_health(app.config["DATABASE_PATH"])
        dataset_info = _safe_load_json(app.config["ACTIVE_DATASET_INFO_PATH"])

        return (
            jsonify(
                {
                    "status": "ok",
                    "app_name": APP_NAME,
                    "version": APP_VERSION,
                    "timestamp": datetime.now(timezone.utc).strftime(
                        "%Y-%m-%dT%H:%M:%SZ"
                    ),
                    "model": model_status,
                    "database": db_status,
                    "dataset_available": os.path.exists(
                        app.config["DEFAULT_DATASET_CSV"]
                    ),
                    "dataset_name": dataset_info.get("name") if dataset_info else None,
                }
            ),
            200,
        )

    @app.route("/api/predict", methods=["POST"])
    def predict_sms():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Request body must be valid JSON."}), 400

        raw_message = data.get("message")
        if raw_message is None or not isinstance(raw_message, str):
            return jsonify({"error": "Field 'message' is required and must be text."}), 400

        trimmed = raw_message.strip()
        if not trimmed:
            return jsonify({"error": "SMS message cannot be empty."}), 400

        if len(trimmed) > MAX_MESSAGE_LENGTH:
            return (
                jsonify(
                    {
                        "error": f"SMS message exceeds maximum allowed length of "
                        f"{MAX_MESSAGE_LENGTH} characters."
                    }
                ),
                400,
            )

        if not manager.is_model_available():
            return (
                jsonify(
                    {
                        "error": "Prediction unavailable: no trained model found. "
                        "Train the model using train_model.py or via Dataset Explorer."
                    }
                ),
                503,
            )

        try:
            result = manager.predict(trimmed)
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except RuntimeError as exc:
            return jsonify({"error": str(exc)}), 503
        except Exception:
            return (
                jsonify({"error": "Failed to classify the SMS message."}),
                500,
            )

        db_record = insert_prediction(
            message=trimmed,
            predicted_label=result["predicted_label"],
            spam_probability=result["spam_probability"],
            ham_probability=result["ham_probability"],
            confidence=result["confidence"],
            db_path=app.config["DATABASE_PATH"],
        )

        return (
            jsonify(
                {
                    "prediction_id": db_record["prediction_id"],
                    "timestamp": db_record["timestamp"],
                    "message": trimmed,
                    "predicted_label": result["predicted_label"],
                    "spam_probability": result["spam_probability"],
                    "ham_probability": result["ham_probability"],
                    "confidence": result["confidence"],
                    "explanation": result["explanation"],
                    "top_features": result["top_features"],
                }
            ),
            200,
        )

    @app.route("/api/stats", methods=["GET"])
    def get_stats():
        stats = get_prediction_stats(app.config["DATABASE_PATH"])
        metadata = load_model_metadata(app.config["METADATA_PATH"])
        dataset_info = _safe_load_json(app.config["ACTIVE_DATASET_INFO_PATH"])
        model_status = manager.get_status()

        return (
            jsonify(
                {
                    "total_sms_analyzed": stats["total_sms_analyzed"],
                    "total_spam": stats["total_spam"],
                    "total_ham": stats["total_ham"],
                    "model_accuracy": (
                        metadata["metrics"]["accuracy"] if metadata else None
                    ),
                    "model_status": model_status,
                    "dataset_information": dataset_info
                    or (metadata.get("dataset") if metadata else None),
                    "recent_predictions": stats["recent_predictions"],
                    "activity_over_time": stats["activity_over_time"],
                }
            ),
            200,
        )

    @app.route("/api/history", methods=["GET"])
    def history():
        search = request.args.get("search", "", type=str)
        label = request.args.get("label", "ALL", type=str)
        sort = request.args.get("sort", "newest", type=str)
        date_from = request.args.get("date_from", None, type=str)
        date_to = request.args.get("date_to", None, type=str)
        export_fmt = request.args.get("export", "", type=str).lower()

        if export_fmt == "csv":
            rows = get_all_predictions_for_export(
                search=search,
                label=label,
                sort=sort,
                date_from=date_from,
                date_to=date_to,
                db_path=app.config["DATABASE_PATH"],
            )
            output = io.StringIO()
            writer = csv.writer(output)
            writer.writerow(
                [
                    "ID",
                    "Message",
                    "Predicted Result",
                    "Spam Probability",
                    "Ham Probability",
                    "Confidence",
                    "Date and Time (UTC)",
                ]
            )
            for r in rows:
                writer.writerow(
                    [
                        r["id"],
                        r["message"],
                        r["predicted_label"],
                        f"{r['spam_probability'] * 100:.2f}%",
                        f"{r['ham_probability'] * 100:.2f}%",
                        f"{r['confidence'] * 100:.2f}%",
                        r["created_at"],
                    ]
                )
            return Response(
                output.getvalue(),
                mimetype="text/csv",
                headers={
                    "Content-Disposition": "attachment; filename=sms_shield_history.csv"
                },
            )

        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 15, type=int)

        result = get_predictions(
            search=search,
            label=label,
            sort=sort,
            date_from=date_from,
            date_to=date_to,
            page=page,
            per_page=per_page,
            db_path=app.config["DATABASE_PATH"],
        )
        return jsonify(result), 200

    @app.route("/api/history", methods=["DELETE"])
    def delete_history():
        confirm_param = request.args.get("confirm", "").lower() == "true"
        body = request.get_json(silent=True) or {}
        confirm_body = bool(body.get("confirm", False)) if isinstance(body, dict) else False

        if not (confirm_param or confirm_body):
            return (
                jsonify(
                    {
                        "error": "Explicit confirmation required to clear prediction history."
                    }
                ),
                400,
            )

        deleted = clear_predictions(app.config["DATABASE_PATH"])
        return (
            jsonify(
                {
                    "message": "Prediction history cleared successfully.",
                    "deleted_count": deleted,
                }
            ),
            200,
        )

    @app.route("/api/dataset/info", methods=["GET"])
    def dataset_info():
        active_info = _safe_load_json(app.config["ACTIVE_DATASET_INFO_PATH"])
        staged_info = _safe_load_json(app.config["STAGED_DATASET_INFO_PATH"])
        dataset_exists = os.path.exists(app.config["DEFAULT_DATASET_CSV"])

        # Fallback: compute live summary from CSV if info json is missing
        if dataset_exists and not active_info:
            try:
                df, stats = load_csv_dataset(app.config["DEFAULT_DATASET_CSV"])
                active_info = {
                    "name": "SMS Dataset",
                    "source": "Local CSV",
                    "filename": os.path.basename(app.config["DEFAULT_DATASET_CSV"]),
                    **stats,
                }
            except Exception:
                active_info = None

        return (
            jsonify(
                {
                    "dataset_available": dataset_exists and active_info is not None,
                    "dataset": active_info,
                    "staged_dataset": (
                        staged_info
                        if staged_info and os.path.exists(app.config["STAGED_DATASET_CSV"])
                        else None
                    ),
                }
            ),
            200,
        )

    @app.route("/api/dataset/preview", methods=["GET"])
    def dataset_preview():
        csv_path = app.config["DEFAULT_DATASET_CSV"]
        if not os.path.exists(csv_path):
            return (
                jsonify(
                    {
                        "dataset_available": False,
                        "error": "No dataset is currently loaded. Upload a CSV dataset or run train_model.py.",
                        "items": [],
                        "total": 0,
                        "page": 1,
                        "per_page": 20,
                        "total_pages": 1,
                    }
                ),
                404,
            )

        search = request.args.get("search", "", type=str).strip().lower()
        label = request.args.get("label", "ALL", type=str).strip().lower()
        page = max(1, request.args.get("page", 1, type=int))
        per_page = max(1, min(100, request.args.get("per_page", 20, type=int)))

        try:
            df = pd.read_csv(csv_path, encoding="utf-8")
            df = df.reset_index().rename(columns={"index": "row_id"})
            df["row_id"] = df["row_id"] + 1

            if label in ("spam", "ham"):
                df = df[df["label"].astype(str).str.lower() == label]

            if search:
                mask = df["message"].astype(str).str.lower().str.contains(
                    re.escape(search), regex=True
                )
                df = df[mask]

            total = int(len(df))
            total_pages = max(1, ceil(total / per_page)) if total > 0 else 1
            start = (page - 1) * per_page
            slice_df = df.iloc[start : start + per_page]

            items = [
                {
                    "row_id": int(row["row_id"]),
                    "label": str(row["label"]).upper(),
                    "message": str(row["message"]),
                    "length": len(str(row["message"])),
                }
                for _, row in slice_df.iterrows()
            ]

            return (
                jsonify(
                    {
                        "dataset_available": True,
                        "items": items,
                        "total": total,
                        "page": page,
                        "per_page": per_page,
                        "total_pages": total_pages,
                    }
                ),
                200,
            )
        except Exception:
            return jsonify({"error": "Failed to read dataset preview."}), 500

    @app.route("/api/dataset/upload", methods=["POST"])
    def dataset_upload():
        if "file" not in request.files:
            return jsonify({"error": "No file field provided in upload request."}), 400

        uploaded = request.files["file"]
        if not uploaded or not uploaded.filename:
            return jsonify({"error": "No file selected for upload."}), 400

        safe_name = _sanitize_filename(uploaded.filename)
        if not safe_name.lower().endswith(".csv"):
            return (
                jsonify({"error": "Invalid file type. Only .csv files are supported."}),
                400,
            )

        temp_upload_path = app.config["STAGED_DATASET_CSV"] + ".uploading"
        try:
            uploaded.save(temp_upload_path)
            if os.path.getsize(temp_upload_path) == 0:
                raise ValueError("Uploaded CSV file is empty.")

            clean_df, stats = load_csv_dataset(temp_upload_path)
            # Save validated normalized CSV to staging location (do NOT overwrite active model/dataset yet)
            clean_df[["label", "message"]].to_csv(
                app.config["STAGED_DATASET_CSV"], index=False, encoding="utf-8"
            )

            staged_info = {
                "name": f"Uploaded Dataset ({safe_name})",
                "source": "User CSV Upload",
                "source_url": None,
                "retrieval_date": datetime.now(timezone.utc).strftime(
                    "%Y-%m-%dT%H:%M:%SZ"
                ),
                "filename": safe_name,
                **stats,
            }
            with open(app.config["STAGED_DATASET_INFO_PATH"], "w", encoding="utf-8") as f:
                json.dump(staged_info, f, indent=2)

            return (
                jsonify(
                    {
                        "message": "Dataset validated and staged successfully. Confirm model training to activate it.",
                        "requires_confirmation": True,
                        "staged_dataset": staged_info,
                    }
                ),
                200,
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception:
            return (
                jsonify(
                    {
                        "error": "Failed to parse uploaded CSV file. Ensure it is a valid UTF-8/Latin-1 CSV."
                    }
                ),
                400,
            )
        finally:
            if os.path.exists(temp_upload_path):
                try:
                    os.remove(temp_upload_path)
                except OSError:
                    pass

    @app.route("/api/model/performance", methods=["GET"])
    def model_performance():
        metadata = load_model_metadata(app.config["METADATA_PATH"])
        if not metadata or not manager.is_model_available():
            return (
                jsonify(
                    {
                        "model_available": False,
                        "error": "No trained model evaluation metrics found. Train the model first.",
                    }
                ),
                404,
            )

        return jsonify({"model_available": True, **metadata}), 200

    @app.route("/api/model/train", methods=["POST"])
    def train_model_endpoint():
        body = request.get_json(silent=True) or {}
        if not isinstance(body, dict) or body.get("confirm") is not True:
            return (
                jsonify(
                    {
                        "error": "Explicit confirmation ('confirm': true) is required before training and replacing the active model."
                    }
                ),
                400,
            )

        source = str(body.get("source", "staged")).lower()
        if source not in ("staged", "active"):
            return jsonify({"error": "Invalid training source. Use 'staged' or 'active'."}), 400

        if source == "staged":
            csv_path = app.config["STAGED_DATASET_CSV"]
            info_path = app.config["STAGED_DATASET_INFO_PATH"]
            if not os.path.exists(csv_path):
                return (
                    jsonify(
                        {"error": "No staged dataset found. Upload a valid CSV file first."}
                    ),
                    400,
                )
            dataset_info = _safe_load_json(info_path)
            promote_csv = app.config["DEFAULT_DATASET_CSV"]
            promote_info = app.config["ACTIVE_DATASET_INFO_PATH"]
        else:
            csv_path = app.config["DEFAULT_DATASET_CSV"]
            if not os.path.exists(csv_path):
                return (
                    jsonify(
                        {
                            "error": "No active dataset found. Upload a CSV dataset or run train_model.py."
                        }
                    ),
                    404,
                )
            dataset_info = _safe_load_json(app.config["ACTIVE_DATASET_INFO_PATH"])
            promote_csv = None
            promote_info = None

        try:
            metadata = train_and_save_model(
                dataset_csv_path=csv_path,
                dataset_info_override=dataset_info,
                model_path=app.config["MODEL_PATH"],
                metadata_path=app.config["METADATA_PATH"],
                analytics_cache_path=app.config["ANALYTICS_CACHE_PATH"],
                promote_dataset_csv=promote_csv,
                promote_dataset_info_path=promote_info,
            )
            manager.load(force_reload=True)

            # Clean up staged files after successful promotion
            if source == "staged":
                for p in (
                    app.config["STAGED_DATASET_CSV"],
                    app.config["STAGED_DATASET_INFO_PATH"],
                ):
                    if os.path.exists(p):
                        try:
                            os.remove(p)
                        except OSError:
                            pass

            return (
                jsonify(
                    {
                        "message": "Model trained and activated successfully.",
                        "metadata": metadata,
                    }
                ),
                200,
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400
        except Exception:
            return (
                jsonify(
                    {
                        "error": "Model training failed. Any previously active model remains unchanged."
                    }
                ),
                500,
            )

    @app.route("/api/analytics", methods=["GET"])
    def analytics():
        data = get_combined_analytics(
            cache_path=app.config["ANALYTICS_CACHE_PATH"],
            db_path=app.config["DATABASE_PATH"],
        )
        return jsonify(data), 200

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
