"""Integration tests for SMS SHIELD Flask API endpoints."""

import io
import os

from app import create_app


def test_health_endpoint(isolated_env):
    resp = isolated_env["client"].get("/api/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert data["model"]["model_loaded"] is True
    assert data["database"]["connected"] is True


def test_invalid_and_empty_prediction_requests(isolated_env):
    client = isolated_env["client"]

    # Invalid JSON / missing field
    r1 = client.post("/api/predict", json={})
    assert r1.status_code == 400

    # Empty whitespace message
    r2 = client.post("/api/predict", json={"message": "    "})
    assert r2.status_code == 400

    # Over-length message
    r3 = client.post("/api/predict", json={"message": "a" * 2500})
    assert r3.status_code == 400


def test_valid_prediction_persistence_and_history_workflow(isolated_env):
    client = isolated_env["client"]

    r_pred = client.post(
        "/api/predict",
        json={"message": "Congratulations! You won a free cash prize. Call now!"},
    )
    assert r_pred.status_code == 200
    pred = r_pred.get_json()
    assert pred["predicted_label"] in ("SPAM", "HAM")
    assert abs((pred["spam_probability"] + pred["ham_probability"]) - 1.0) < 1e-4
    assert pred["prediction_id"] >= 1
    assert pred["timestamp"]

    r_ham = client.post(
        "/api/predict",
        json={"message": "Hey, are we still meeting at the library tomorrow?"},
    )
    assert r_ham.status_code == 200

    # Stats updated
    r_stats = client.get("/api/stats")
    assert r_stats.status_code == 200
    stats = r_stats.get_json()
    assert stats["total_sms_analyzed"] == 2

    # History retrieval & filtering
    r_hist = client.get("/api/history?search=library")
    assert r_hist.status_code == 200
    hist = r_hist.get_json()
    assert hist["total"] == 1
    assert "library" in hist["items"][0]["message"].lower()

    # CSV export
    r_csv = client.get("/api/history?export=csv")
    assert r_csv.status_code == 200
    assert "text/csv" in r_csv.content_type
    assert b"Predicted Result" in r_csv.data

    # Deletion requires confirmation
    r_del_no_confirm = client.delete("/api/history")
    assert r_del_no_confirm.status_code == 400

    r_del_ok = client.delete("/api/history?confirm=true")
    assert r_del_ok.status_code == 200
    assert r_del_ok.get_json()["deleted_count"] == 2


def test_dataset_and_performance_endpoints(isolated_env):
    client = isolated_env["client"]

    r_info = client.get("/api/dataset/info")
    assert r_info.status_code == 200
    assert r_info.get_json()["dataset_available"] is True

    r_prev = client.get("/api/dataset/preview?page=1&per_page=5")
    assert r_prev.status_code == 200
    assert len(r_prev.get_json()["items"]) == 5

    r_perf = client.get("/api/model/performance")
    assert r_perf.status_code == 200
    perf = r_perf.get_json()
    assert perf["model_available"] is True
    assert "accuracy" in perf["metrics"]
    assert "confusion_matrix" in perf

    r_analytics = client.get("/api/analytics")
    assert r_analytics.status_code == 200
    analytics = r_analytics.get_json()
    assert analytics["dataset_analytics"]["source"] == "training_dataset"
    assert analytics["prediction_analytics"]["source"] == "user_prediction_history"


def test_missing_model_endpoint_behavior(tmp_path):
    app = create_app(
        {
            "TESTING": True,
            "DATABASE_PATH": str(tmp_path / "empty.db"),
            "MODEL_PATH": str(tmp_path / "no_model.joblib"),
            "METADATA_PATH": str(tmp_path / "no_meta.json"),
            "ANALYTICS_CACHE_PATH": str(tmp_path / "no_analytics.json"),
            "DEFAULT_DATASET_CSV": str(tmp_path / "no_data.csv"),
            "ACTIVE_DATASET_INFO_PATH": str(tmp_path / "no_info.json"),
        }
    )
    client = app.test_client()

    r_pred = client.post("/api/predict", json={"message": "Hello"})
    assert r_pred.status_code == 503

    r_perf = client.get("/api/model/performance")
    assert r_perf.status_code == 404


def test_dataset_upload_and_confirmed_retraining(isolated_env):
    client = isolated_env["client"]

    # 1. Invalid file extension
    r_bad_ext = client.post(
        "/api/dataset/upload",
        data={"file": (io.BytesIO(b"hello"), "bad.txt")},
        content_type="multipart/form-data",
    )
    assert r_bad_ext.status_code == 400

    # 2. Invalid CSV columns
    r_bad_cols = client.post(
        "/api/dataset/upload",
        data={"file": (io.BytesIO(b"foo,bar\n1,2\n"), "wrong.csv")},
        content_type="multipart/form-data",
    )
    assert r_bad_cols.status_code == 400

    # 3. Valid CSV upload stages dataset without overwriting working model
    rows = ["category,text"]
    for i in range(12):
        rows.append(f"spam,Win free cash prize {i} call 0900123{i}")
    for i in range(14):
        rows.append(f"ham,Meeting at college library room {i} tomorrow")
    csv_bytes = "\n".join(rows).encode("utf-8")

    r_ok = client.post(
        "/api/dataset/upload",
        data={"file": (io.BytesIO(csv_bytes), "custom_sms.csv")},
        content_type="multipart/form-data",
    )
    assert r_ok.status_code == 200
    assert r_ok.get_json()["requires_confirmation"] is True

    # 4. Training without confirmation is rejected
    r_no_confirm = client.post("/api/model/train", json={"source": "staged"})
    assert r_no_confirm.status_code == 400

    # 5. Confirmed training succeeds and updates active model
    r_train = client.post(
        "/api/model/train", json={"source": "staged", "confirm": True}
    )
    assert r_train.status_code == 200
    assert r_train.get_json()["metadata"]["dataset"]["total_records"] == 26
