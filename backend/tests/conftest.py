"""Shared pytest fixtures for SMS SHIELD backend tests."""

import os
import sys

import pandas as pd
import pytest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import create_app
from train_model import train_and_save_model


def build_sample_csv(path: str) -> str:
    """Create a small, realistic labeled SMS CSV purely for isolated unit tests."""
    rows = [
        ("spam", "Congratulations! You won a free cash prize of $1000. Call 09061234567 now!"),
        ("spam", "URGENT! Your mobile number won £2000. Claim your reward at www.win-prize.com"),
        ("spam", "Free entry in 2 a weekly comp to win FA Cup final tkts. Text WIN to 87121"),
        ("spam", "SIX chances to win CASH! From 100 to 20,000 pounds txt CSH11 and send to 87575"),
        ("spam", "WINNER!! As a valued network customer you have been selected to receive £900 prize reward!"),
        ("spam", "Private! Your 2003 Account Statement shows 800 un-redeemed S.I.M. points. Call 08718738001"),
        ("spam", "Had your mobile 11 months or more? U R entitled to Update to the latest colour mobiles for Free!"),
        ("spam", "You are awarded a SiPix Digital Camera! call 09061221061 from landline. Delivery within 28days."),
        ("spam", "Sunshine Quiz Wkly Q! Win a top Sony DVD player if u know which country is Algarve?"),
        ("spam", "Want 2 get laid tonight? Want real Dogging locations sent direct 2 ur Mob? Txt SEX to 89555"),
        ("spam", "Claim your FREE ringtone now! Reply YES to 8007 and get 50% off"),
        ("spam", "Hot live fantasy chat! Call 09095350301 now to connect with singles"),
        ("ham", "Hey, are we still meeting at the library tomorrow afternoon?"),
        ("ham", "Ok lar... Joking wif u oni... see you at lunch."),
        ("ham", "I'm gonna be home soon and i don't want to talk about this stuff anymore tonight."),
        ("ham", "Nah I don't think he goes to usf, he lives around here though"),
        ("ham", "Have a great weekend! Let me know when you reach home safely."),
        ("ham", "Can you please send me the project notes before our lecture?"),
        ("ham", "Sorry, I'll call you later after my meeting finishes."),
        ("ham", "Just finished dinner, heading back to the hostel now."),
        ("ham", "Did you check the assignment deadline on the college portal?"),
        ("ham", "Thank you for helping me debug the Python script today."),
        ("ham", "Please pick up some milk and bread on your way back."),
        ("ham", "Good morning! Hope your exam preparation is going well."),
    ]
    df = pd.DataFrame(rows, columns=["label", "message"])
    df.to_csv(path, index=False, encoding="utf-8")
    return path


@pytest.fixture
def isolated_env(tmp_path):
    """Provide isolated paths for DB, dataset, model, and Flask test client."""
    db_path = str(tmp_path / "test_sms_shield.db")
    dataset_csv = str(tmp_path / "dataset.csv")
    active_info = str(tmp_path / "active_dataset.json")
    staged_csv = str(tmp_path / "staged.csv")
    staged_info = str(tmp_path / "staged_dataset.json")
    model_path = str(tmp_path / "model.joblib")
    metadata_path = str(tmp_path / "metadata.json")
    analytics_path = str(tmp_path / "analytics.json")

    build_sample_csv(dataset_csv)
    train_and_save_model(
        dataset_csv_path=dataset_csv,
        dataset_info_override={
            "name": "Test SMS Dataset",
            "source": "Pytest Fixture",
            "source_url": None,
            "retrieval_date": "2026-12-09T00:00:00Z",
            "filename": "dataset.csv",
        },
        model_path=model_path,
        metadata_path=metadata_path,
        analytics_cache_path=analytics_path,
    )

    app = create_app(
        {
            "TESTING": True,
            "DATABASE_PATH": db_path,
            "MODEL_PATH": model_path,
            "METADATA_PATH": metadata_path,
            "ANALYTICS_CACHE_PATH": analytics_path,
            "DEFAULT_DATASET_CSV": dataset_csv,
            "ACTIVE_DATASET_INFO_PATH": active_info,
            "STAGED_DATASET_CSV": staged_csv,
            "STAGED_DATASET_INFO_PATH": staged_info,
        }
    )

    return {
        "app": app,
        "client": app.test_client(),
        "db_path": db_path,
        "model_path": model_path,
        "metadata_path": metadata_path,
        "dataset_csv": dataset_csv,
        "tmp_path": tmp_path,
    }
