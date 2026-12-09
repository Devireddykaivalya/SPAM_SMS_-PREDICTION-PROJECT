"""Pytest integration and unit tests for SMS GUARD backend."""

import os
import sys

import pytest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ["SMS_GUARD_FORCE_SQLITE"] = "1"

from app import create_app
from preprocessing import match_custom_keywords, preprocess_text


@pytest.fixture
def client(tmp_path):
    db_file = str(tmp_path / "test_guard.db")
    application = create_app(sqlite_path=db_file)
    application.config["TESTING"] = True
    return application.test_client()


def test_configurable_preprocessing_and_keywords():
    raw = "URGENT!! Visit https://bit.ly/claim or call 9876543210 for FREE prize!"
    cleaned = preprocess_text(
        raw,
        {
            "lowercaseNormalization": True,
            "urlPhoneTagging": True,
            "punctuationRemoval": True,
            "stopwordFiltering": False,
        },
    )
    assert "__url__" in cleaned
    assert "__phone__" in cleaned
    assert "!" not in cleaned

    hits = match_custom_keywords("Urgent KYC verification needed", ["kyc", "lottery"])
    assert hits == ["kyc"]


def test_health_and_model_insights(client):
    r_health = client.get("/api/health")
    assert r_health.status_code == 200
    assert r_health.get_json()["modelLoaded"] is True

    r_insights = client.get("/api/model-insights")
    assert r_insights.status_code == 200
    insights = r_insights.get_json()
    assert "metrics" in insights
    assert "confusionMatrix" in insights


def test_predict_and_detection_crud(client):
    r_empty = client.post("/api/predict", json={"message": "   "})
    assert r_empty.status_code == 400

    r_spam = client.post(
        "/api/predict",
        json={
            "message": "CONGRATULATIONS! Claim your free cash lottery prize now at http://bit.ly/win!",
            "settings": {
                "spamThreshold": 50,
                "customKeywords": ["lottery", "claim now"],
                "preprocessing": {
                    "lowercaseNormalization": True,
                    "urlPhoneTagging": True,
                    "punctuationRemoval": True,
                    "stopwordFiltering": False,
                },
            },
        },
    )
    assert r_spam.status_code == 200
    pred = r_spam.get_json()
    assert pred["label"] == "Spam"
    assert pred["spamProbability"] >= 50

    # Save detection
    r_save = client.post(
        "/api/detections",
        json={
            "id": "MSG-9999",
            "message": "Test spam message",
            "result": "Spam",
            "spamProbability": pred["spamProbability"],
            "hamProbability": pred["hamProbability"],
            "thresholdUsed": 50,
            "tokens": pred["tokens"],
        },
    )
    assert r_save.status_code == 201

    r_list = client.get("/api/detections?search=MSG-9999")
    assert r_list.status_code == 200
    assert r_list.get_json()["total"] == 1

    r_del = client.delete("/api/detections/MSG-9999")
    assert r_del.status_code == 200


def test_settings_and_analytics_endpoints(client):
    r_get = client.get("/api/settings")
    assert r_get.status_code == 200
    s = r_get.get_json()
    assert s["spamThreshold"] == 50

    s["spamThreshold"] = 35
    s["sensitivityMode"] = "Strict"
    r_put = client.put("/api/settings", json=s)
    assert r_put.status_code == 200
    assert r_put.get_json()["spamThreshold"] == 35

    r_ana = client.get("/api/analytics?days=30")
    assert r_ana.status_code == 200
    ana = r_ana.get_json()
    assert ana["total"] == 12
    assert len(ana["dailySeries"]) == 7
