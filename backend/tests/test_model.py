"""Unit tests for preprocessing, model training, and prediction."""

import os
import pandas as pd
import pytest

from predict import ModelManager
from preprocessing import preprocess_text, validate_and_normalize_dataframe
from train_model import train_and_save_model


def test_preprocess_text_preserves_spam_signals():
    cleaned = preprocess_text("  URGENT!! Win £500 CASH at www.test.com \n")
    assert "£500" in cleaned
    assert "www.test.com" in cleaned
    assert "  " not in cleaned
    assert cleaned == cleaned.lower()


def test_validate_and_normalize_column_variants():
    df = pd.DataFrame(
        {
            "v1": ["spam"] * 6 + ["ham"] * 15 + ["ham"],
            "v2": [f"Free prize {i}" for i in range(6)]
            + [f"Meeting at {i}" for i in range(15)]
            + ["Meeting at 0"],  # duplicate
        }
    )
    normalized, stats = validate_and_normalize_dataframe(df)
    assert list(normalized.columns) == ["label", "message", "clean_message"]
    assert stats["duplicates_removed"] == 1
    assert stats["total_records"] == 21


def test_model_training_and_inference(isolated_env):
    manager = ModelManager(
        model_path=isolated_env["model_path"],
        metadata_path=isolated_env["metadata_path"],
    )
    result = manager.predict("Congratulations! Claim your free cash prize now!")
    assert result["predicted_label"] in ("SPAM", "HAM")
    assert 0.0 <= result["spam_probability"] <= 1.0
    assert 0.0 <= result["ham_probability"] <= 1.0
    assert abs((result["spam_probability"] + result["ham_probability"]) - 1.0) < 1e-4
    assert result["confidence"] == pytest.approx(
        max(result["spam_probability"], result["ham_probability"]), abs=1e-5
    )


def test_missing_model_handling(tmp_path):
    manager = ModelManager(
        model_path=str(tmp_path / "missing.joblib"),
        metadata_path=str(tmp_path / "missing.json"),
    )
    assert manager.is_model_available() is False
    status = manager.get_status()
    assert status["model_loaded"] is False
    with pytest.raises(RuntimeError):
        manager.predict("Hello world")
