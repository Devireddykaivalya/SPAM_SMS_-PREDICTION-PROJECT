"""Flask REST API for SMS GUARD — Intelligent SMS Spam Detection Using Naive Bayes."""

import json
import math
import os
import re
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

import joblib
from flask import Flask, jsonify, request
from flask_cors import CORS
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

from db import DEFAULT_SETTINGS, DatabaseManager
from preprocessing import (
    DEFAULT_PREPROCESSING,
    detect_structural_flags,
    match_custom_keywords,
    preprocess_text,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")
VECTORIZER_PATH = os.path.join(MODEL_DIR, "vectorizer.pkl")
NB_MODEL_PATH = os.path.join(MODEL_DIR, "nb_model.pkl")
METRICS_PATH = os.path.join(MODEL_DIR, "metrics.json")

EXTRA_STOPWORDS = set(ENGLISH_STOP_WORDS) | {
    "your", "you", "have", "been", "for", "with", "this", "that",
    "from", "will", "just", "now", "are", "the", "and",
}


def create_app(sqlite_path: str = None) -> Flask:
    app = Flask(__name__)
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                    "http://localhost:3000",
                ]
            }
        },
    )

    db = DatabaseManager(sqlite_path=sqlite_path) if sqlite_path else DatabaseManager()
    app.extensions["db"] = db

    def load_artifacts():
        if not (os.path.exists(VECTORIZER_PATH) and os.path.exists(NB_MODEL_PATH)):
            return None, None
        return joblib.load(VECTORIZER_PATH), joblib.load(NB_MODEL_PATH)

    @app.route("/api/health", methods=["GET"])
    def health():
        vec, model = load_artifacts()
        return jsonify(
            {
                "status": "ok",
                "app": "SMS GUARD",
                "modelLoaded": vec is not None and model is not None,
                "storageMode": db.storage_mode,
            }
        )

    @app.route("/api/predict", methods=["POST"])
    def predict():
        t0 = time.perf_counter()
        data = request.get_json(silent=True) or {}
        message = str(data.get("message", "")).strip()
        if not message:
            return jsonify({"error": "Please enter an SMS message to analyze."}), 400
        if len(message) > 2000:
            return jsonify({"error": "Message exceeds 2000 characters."}), 400

        vectorizer, nb_model = load_artifacts()
        if vectorizer is None or nb_model is None:
            return jsonify({"error": "Trained ML artifacts not found. Run train_model.py."}), 503

        active_settings = data.get("settings") or db.get_settings()
        prep_opts = {
            **DEFAULT_PREPROCESSING,
            **(active_settings.get("preprocessing") or {}),
        }
        threshold_used = float(active_settings.get("spamThreshold", 50))
        custom_keywords = active_settings.get("customKeywords") or []

        preprocessed_preview = preprocess_text(message, prep_opts)
        vec_input = vectorizer.transform([preprocessed_preview])

        classes = [str(c).lower() for c in nb_model.classes_]
        spam_idx = classes.index("spam")
        ham_idx = classes.index("ham")

        # Start from MultinomialNB log-posterior ratio
        log_probs = nb_model.predict_log_proba(vec_input)[0]
        log_odds = float(log_probs[spam_idx] - log_probs[ham_idx])

        # Apply +3.2 log-odds boost per matched custom keyword
        matched_keywords = match_custom_keywords(message, custom_keywords)
        if matched_keywords:
            log_odds += 3.2 * len(matched_keywords)

        # Convert boosted log-odds back to normalized probability via sigmoid
        spam_prob = 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, log_odds))))
        ham_prob = 1.0 - spam_prob

        spam_pct = round(spam_prob * 100.0, 2)
        ham_pct = round(ham_prob * 100.0, 2)
        label = "Spam" if spam_pct >= threshold_used else "Ham"
        confidence = round(max(spam_pct, ham_pct), 2)

        # Extract top weighted tokens from MultinomialNB + custom keywords + structural flags
        feature_names = vectorizer.get_feature_names_out()
        log_diff = nb_model.feature_log_prob_[spam_idx] - nb_model.feature_log_prob_[ham_idx]
        nonzero = vec_input.nonzero()[1]

        tokens: List[Dict[str, Any]] = []
        seen = set()
        for kw in matched_keywords:
            tokens.append({"token": kw, "score": 3.2, "source": "custom"})
            seen.add(kw.lower())

        flags = detect_structural_flags(message)
        if flags["has_url"]:
            tokens.append({"token": "URL detected", "score": 1.85, "source": "pattern"})
        if flags["has_phone"]:
            tokens.append({"token": "Phone detected", "score": 1.75, "source": "pattern"})

        model_tokens = []
        for idx in nonzero:
            tok = str(feature_names[idx])
            if tok in ("__url__", "__phone__") or tok.lower() in seen:
                continue
            score = round(float(log_diff[idx]), 2)
            model_tokens.append({"token": tok, "score": score, "source": "nb"})

        if label == "Spam":
            model_tokens.sort(key=lambda x: x["score"], reverse=True)
        else:
            model_tokens.sort(key=lambda x: x["score"])

        for item in model_tokens[:5]:
            tokens.append(item)

        elapsed_ms = max(1, round((time.perf_counter() - t0) * 1000, 1))
        token_count = len(preprocessed_preview.split()) if preprocessed_preview else 0

        return jsonify(
            {
                "label": label,
                "spamProbability": spam_pct,
                "hamProbability": ham_pct,
                "confidence": confidence,
                "thresholdUsed": threshold_used,
                "preprocessedPreview": preprocessed_preview,
                "processingTimeMs": elapsed_ms,
                "tokens": tokens[:6],
                "tokenCount": token_count,
            }
        )

    @app.route("/api/detections", methods=["GET"])
    def get_detections():
        search = request.args.get("search", "", type=str)
        result = request.args.get("result", "All", type=str)
        date = request.args.get("date", "", type=str)
        days = request.args.get("days", None, type=int)
        page = request.args.get("page", 1, type=int)
        limit = request.args.get("limit", 6, type=int)

        res = db.list_detections(
            search=search, result=result, date=date, days=days, page=page, limit=limit
        )
        return jsonify(res)

    @app.route("/api/detections", methods=["POST"])
    def create_detection():
        data = request.get_json(silent=True) or {}
        if not data.get("message") or data.get("result") not in ("Spam", "Ham"):
            return jsonify({"error": "Invalid detection payload."}), 400
        saved = db.insert_detection(data)
        return jsonify(saved), 201

    @app.route("/api/detections/<record_id>", methods=["DELETE"])
    def remove_detection(record_id: str):
        deleted = db.delete_detection(record_id)
        if not deleted:
            return jsonify({"error": "Detection record not found."}), 404
        return jsonify({"deleted": True, "id": record_id})

    @app.route("/api/analytics", methods=["GET"])
    def analytics():
        days = request.args.get("days", 30, type=int)
        records = db.get_all_detections(days=days)
        total = len(records)
        spam_records = [r for r in records if r["result"] == "Spam"]
        ham_records = [r for r in records if r["result"] == "Ham"]
        spam_count = len(spam_records)
        ham_count = len(ham_records)
        spam_rate = round((spam_count / total) * 100, 1) if total else 0.0

        # Build 7-day series
        today = datetime.now(timezone.utc).date()
        daily_series = []
        for offset in range(6, -1, -1):
            day_date = today - timedelta(days=offset)
            day_key = day_date.strftime("%Y-%m-%d")
            day_label = "Today" if offset == 0 else day_date.strftime("%a")
            day_items = [r for r in records if str(r["date"]).startswith(day_key)]
            daily_series.append(
                {
                    "date": day_key,
                    "label": day_label,
                    "total": len(day_items),
                    "spam": sum(1 for r in day_items if r["result"] == "Spam"),
                    "ham": sum(1 for r in day_items if r["result"] == "Ham"),
                }
            )

        term_counter: Counter = Counter()
        for r in spam_records:
            words = re.findall(r"[a-zA-Z]{3,}", r["message"].lower())
            term_counter.update(w for w in words if w not in EXTRA_STOPWORDS)

        top_terms = [{"term": t, "count": c} for t, c in term_counter.most_common(8)]

        return jsonify(
            {
                "total": total,
                "spamCount": spam_count,
                "hamCount": ham_count,
                "spamRate": spam_rate,
                "dailySeries": daily_series,
                "topSpamTerms": top_terms,
            }
        )

    @app.route("/api/model-insights", methods=["GET"])
    def model_insights():
        if os.path.exists(METRICS_PATH):
            with open(METRICS_PATH, "r", encoding="utf-8") as f:
                return jsonify(json.load(f))
        return jsonify({"error": "Model insights not generated yet."}), 404

    @app.route("/api/settings", methods=["GET"])
    def get_settings():
        return jsonify(db.get_settings())

    @app.route("/api/settings", methods=["PUT"])
    def put_settings():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid settings JSON."}), 400
        updated = db.update_settings(data)
        return jsonify(updated)

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
