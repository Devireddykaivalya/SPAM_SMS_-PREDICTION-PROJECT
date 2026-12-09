"""Dataset acquisition, model training, and artifact persistence for SMS SHIELD."""

import io
import json
import os
import zipfile
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple

import joblib
import pandas as pd
import requests
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from analytics import compute_dataset_analytics
from config import (
    ACTIVE_DATASET_INFO_PATH,
    ANALYTICS_CACHE_PATH,
    DATASET_DIR,
    DEFAULT_DATASET_CSV,
    LAPLACE_ALPHA,
    METADATA_PATH,
    MODEL_PATH,
    RANDOM_STATE,
    TEST_SIZE,
    UCI_DATASET_PAGE_URL,
    UCI_DATASET_ZIP_URL,
)
from evaluation import evaluate_model
from preprocessing import validate_and_normalize_dataframe


def download_uci_dataset(target_csv_path: str = DEFAULT_DATASET_CSV) -> Dict[str, Any]:
    """Download and parse the official UCI SMS Spam Collection dataset."""
    response = requests.get(UCI_DATASET_ZIP_URL, timeout=30)
    response.raise_for_status()

    with zipfile.ZipFile(io.BytesIO(response.content)) as zf:
        member_name = None
        for name in zf.namelist():
            if name.endswith("SMSSpamCollection"):
                member_name = name
                break
        if not member_name:
            raise RuntimeError(
                "Downloaded archive does not contain SMSSpamCollection file."
            )

        raw_bytes = zf.read(member_name)

    # Save raw extracted file for transparency
    raw_file_path = os.path.join(DATASET_DIR, "SMSSpamCollection")
    with open(raw_file_path, "wb") as f:
        f.write(raw_bytes)

    raw_df = pd.read_csv(
        io.BytesIO(raw_bytes),
        sep="\t",
        header=None,
        names=["label", "message"],
        encoding="utf-8",
        encoding_errors="replace",
        quoting=3,  # Keep quotes inside SMS messages intact
    )

    clean_df, stats = validate_and_normalize_dataframe(raw_df)
    clean_df[["label", "message"]].to_csv(target_csv_path, index=False, encoding="utf-8")

    retrieval_date = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    dataset_info = {
        "name": "UCI SMS Spam Collection",
        "source": "UCI Machine Learning Repository",
        "source_url": UCI_DATASET_PAGE_URL,
        "download_url": UCI_DATASET_ZIP_URL,
        "retrieval_date": retrieval_date,
        "filename": os.path.basename(target_csv_path),
        "raw_records": stats["raw_records"],
        "empty_or_null_removed": stats["empty_or_null_removed"],
        "duplicates_removed": stats["duplicates_removed"],
        "total_records": stats["total_records"],
        "spam_records": stats["spam_records"],
        "ham_records": stats["ham_records"],
    }
    with open(ACTIVE_DATASET_INFO_PATH, "w", encoding="utf-8") as f:
        json.dump(dataset_info, f, indent=2)

    return dataset_info


def load_csv_dataset(csv_path: str) -> Tuple[pd.DataFrame, Dict[str, int]]:
    """Read a CSV file with fallback encodings and validate/normalize it."""
    last_error = None
    for encoding in ("utf-8", "utf-8-sig", "latin-1"):
        try:
            df = pd.read_csv(csv_path, encoding=encoding)
            return validate_and_normalize_dataframe(df)
        except UnicodeDecodeError as exc:
            last_error = exc
            continue
    if last_error:
        raise ValueError(f"Could not decode CSV file: {last_error}")
    raise ValueError("Failed to load CSV dataset.")


def train_and_save_model(
    dataset_csv_path: Optional[str] = None,
    dataset_info_override: Optional[Dict[str, Any]] = None,
    model_path: str = MODEL_PATH,
    metadata_path: str = METADATA_PATH,
    analytics_cache_path: str = ANALYTICS_CACHE_PATH,
    promote_dataset_csv: Optional[str] = None,
    promote_dataset_info_path: Optional[str] = None,
) -> Dict[str, Any]:
    """Train Multinomial Naive Bayes pipeline on a dataset and save artifacts atomically."""
    source_csv = dataset_csv_path or DEFAULT_DATASET_CSV
    if not os.path.exists(source_csv):
        raise FileNotFoundError(
            f"Dataset not found at {source_csv}. Download or upload a valid CSV dataset first."
        )

    clean_df, stats = load_csv_dataset(source_csv)

    X = clean_df["clean_message"].values
    y = clean_df["label"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=y,
    )

    pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    min_df=2,
                    max_features=10000,
                    sublinear_tf=True,
                    token_pattern=r"(?u)\b\w+\b|[£$€₹!]",
                ),
            ),
            ("nb", MultinomialNB(alpha=LAPLACE_ALPHA)),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    eval_results = evaluate_model(y_test, y_pred, class_labels=("ham", "spam"))

    # Compute dataset analytics strictly from normalized dataset
    dataset_analytics = compute_dataset_analytics(clean_df)

    # Load or construct dataset provenance info
    dataset_info = dataset_info_override
    if dataset_info is None and os.path.exists(ACTIVE_DATASET_INFO_PATH):
        try:
            with open(ACTIVE_DATASET_INFO_PATH, "r", encoding="utf-8") as f:
                dataset_info = json.load(f)
        except Exception:
            dataset_info = None

    if dataset_info is None:
        dataset_info = {
            "name": "Custom SMS Dataset",
            "source": "Local CSV Dataset",
            "source_url": None,
            "retrieval_date": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "filename": os.path.basename(source_csv),
        }

    # Ensure counts reflect validated normalized dataset while preserving raw download counts
    preserved_raw = dataset_info.get("raw_records", stats["raw_records"])
    preserved_dups = (
        dataset_info.get("duplicates_removed", 0)
        if stats["duplicates_removed"] == 0 and dataset_info.get("total_records") == stats["total_records"]
        else stats["duplicates_removed"]
    )
    dataset_info.update(
        {
            "raw_records": preserved_raw,
            "empty_or_null_removed": stats["empty_or_null_removed"],
            "duplicates_removed": preserved_dups,
            "total_records": stats["total_records"],
            "spam_records": stats["spam_records"],
            "ham_records": stats["ham_records"],
        }
    )

    trained_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    vocab_size = len(pipeline.named_steps["tfidf"].vocabulary_)

    metadata = {
        "algorithm": "Multinomial Naive Bayes (MultinomialNB)",
        "vectorizer": "TF-IDF Vectorizer (unigrams & bigrams, sublinear TF)",
        "laplace_alpha": LAPLACE_ALPHA,
        "vocabulary_size": int(vocab_size),
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "training_samples": int(len(X_train)),
        "testing_samples": int(len(X_test)),
        "classes": [str(c) for c in pipeline.classes_],
        "trained_at": trained_at,
        "dataset": dataset_info,
        "metrics": {
            "accuracy": eval_results["accuracy"],
            "precision": eval_results["precision"],
            "recall": eval_results["recall"],
            "f1_score": eval_results["f1_score"],
        },
        "confusion_matrix": eval_results["confusion_matrix"],
        "classification_report": eval_results["classification_report"],
    }

    # Write artifacts atomically via temporary paths so failed writes never corrupt working model
    tmp_model = model_path + ".tmp"
    tmp_meta = metadata_path + ".tmp"
    tmp_analytics = analytics_cache_path + ".tmp"

    joblib.dump(pipeline, tmp_model)
    # Validate freshly saved pipeline can be loaded and predicts properly
    loaded_check = joblib.load(tmp_model)
    _ = loaded_check.predict_proba(["free prize call now"])

    with open(tmp_meta, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    with open(tmp_analytics, "w", encoding="utf-8") as f:
        json.dump(dataset_analytics, f, indent=2)

    os.replace(tmp_model, model_path)
    os.replace(tmp_meta, metadata_path)
    os.replace(tmp_analytics, analytics_cache_path)

    # If training from a staged dataset, promote it to active dataset now that training succeeded
    if promote_dataset_csv:
        clean_df[["label", "message"]].to_csv(
            promote_dataset_csv, index=False, encoding="utf-8"
        )
    if promote_dataset_info_path:
        with open(promote_dataset_info_path, "w", encoding="utf-8") as f:
            json.dump(dataset_info, f, indent=2)

    return metadata


if __name__ == "__main__":
    if not os.path.exists(DEFAULT_DATASET_CSV):
        print("Downloading UCI SMS Spam Collection dataset...")
        info = download_uci_dataset(DEFAULT_DATASET_CSV)
        print(
            f"Downloaded {info['name']}: {info['total_records']} unique valid records "
            f"({info['spam_records']} spam, {info['ham_records']} ham)."
        )
    else:
        print(f"Using existing dataset at {DEFAULT_DATASET_CSV}")

    print("Training Multinomial Naive Bayes pipeline...")
    result = train_and_save_model()
    print(
        f"Training complete! Accuracy: {result['metrics']['accuracy']:.4f}, "
        f"Precision: {result['metrics']['precision']:.4f}, "
        f"Recall: {result['metrics']['recall']:.4f}, "
        f"F1: {result['metrics']['f1_score']:.4f}"
    )
    print(f"Model saved to: {MODEL_PATH}")
