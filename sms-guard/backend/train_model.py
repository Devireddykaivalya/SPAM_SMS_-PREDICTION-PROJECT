"""Train and evaluate Multinomial Naive Bayes + TF-IDF model for SMS GUARD."""

import io
import json
import os
import urllib.request
import zipfile
from datetime import datetime, timezone

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.naive_bayes import MultinomialNB

from preprocessing import DEFAULT_PREPROCESSING, preprocess_text

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")
os.makedirs(MODEL_DIR, exist_ok=True)

VECTORIZER_PATH = os.path.join(MODEL_DIR, "vectorizer.pkl")
NB_MODEL_PATH = os.path.join(MODEL_DIR, "nb_model.pkl")
METRICS_PATH = os.path.join(MODEL_DIR, "metrics.json")

UCI_ZIP_URL = "https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip"
LOCAL_FALLBACK_RAW = os.path.abspath(
    os.path.join(BASE_DIR, "..", "..", "backend", "dataset", "SMSSpamCollection")
)
LOCAL_RAW_COPY = os.path.join(MODEL_DIR, "SMSSpamCollection")


def load_uci_sms_corpus() -> pd.DataFrame:
    """Load UCI SMS Spam Collection from local copy or download from UCI."""
    raw_bytes = None
    for candidate in (LOCAL_RAW_COPY, LOCAL_FALLBACK_RAW):
        if os.path.exists(candidate):
            with open(candidate, "rb") as f:
                raw_bytes = f.read()
            break

    if raw_bytes is None:
        with urllib.request.urlopen(UCI_ZIP_URL, timeout=30) as resp:
            zip_bytes = resp.read()
        with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
            for name in zf.namelist():
                if name.endswith("SMSSpamCollection"):
                    raw_bytes = zf.read(name)
                    break
        if raw_bytes is None:
            raise RuntimeError("SMSSpamCollection not found in downloaded UCI archive.")
        with open(LOCAL_RAW_COPY, "wb") as f:
            f.write(raw_bytes)

    df = pd.read_csv(
        io.BytesIO(raw_bytes),
        sep="\t",
        header=None,
        names=["label", "message"],
        encoding="utf-8",
        encoding_errors="replace",
        quoting=3,
    )
    df = df.dropna(subset=["label", "message"])
    df["label"] = df["label"].astype(str).str.strip().str.lower()
    df["message"] = df["message"].astype(str).str.strip()
    df = df[df["label"].isin(["ham", "spam"]) & (df["message"].str.len() > 0)]
    return df.reset_index(drop=True)


def train_and_save():
    df = load_uci_sms_corpus()
    df["clean_text"] = df["message"].apply(
        lambda msg: preprocess_text(msg, DEFAULT_PREPROCESSING)
    )

    X = df["clean_text"].values
    y = df["label"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
        token_pattern=r"(?u)\b\w+\b|__URL__|__PHONE__",
    )
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    nb_model = MultinomialNB(alpha=0.1)
    nb_model.fit(X_train_vec, y_train)

    y_pred = nb_model.predict(X_test_vec)
    cm = confusion_matrix(y_test, y_pred, labels=["ham", "spam"])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    # 5-fold stratified CV on full dataset
    X_all_vec = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
        token_pattern=r"(?u)\b\w+\b|__URL__|__PHONE__",
    ).fit_transform(X)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(MultinomialNB(alpha=0.1), X_all_vec, y, cv=cv)

    report = classification_report(
        y_test, y_pred, labels=["ham", "spam"], output_dict=True, zero_division=0
    )

    metrics = {
        "algorithm": "Multinomial Naive Bayes (alpha = 0.1)",
        "vectorizer": "TF-IDF Vectorizer (unigrams + bigrams, max_features=5000)",
        "dataset": {
            "name": "UCI SMS Spam Collection",
            "total": int(len(df)),
            "ham": int((df["label"] == "ham").sum()),
            "spam": int((df["label"] == "spam").sum()),
            "trainSamples": int(len(X_train)),
            "testSamples": int(len(X_test)),
            "cvMeanAccuracy": round(float(cv_scores.mean()) * 100, 2),
        },
        "metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100, 2),
            "precision": round(
                float(precision_score(y_test, y_pred, pos_label="spam", zero_division=0)) * 100,
                2,
            ),
            "recall": round(
                float(recall_score(y_test, y_pred, pos_label="spam", zero_division=0)) * 100,
                2,
            ),
            "f1Score": round(
                float(f1_score(y_test, y_pred, pos_label="spam", zero_division=0)) * 100,
                2,
            ),
            "correctCount": int((y_test == y_pred).sum()),
            "totalTestCount": int(len(y_test)),
        },
        "confusionMatrix": {
            "tp": tp,
            "fn": fn,
            "fp": fp,
            "tn": tn,
            "total": int(len(y_test)),
        },
        "classificationReport": {
            "ham": {
                "precision": round(float(report["ham"]["precision"]) * 100, 1),
                "recall": round(float(report["ham"]["recall"]) * 100, 1),
                "f1Score": round(float(report["ham"]["f1-score"]) * 100, 1),
                "support": int(report["ham"]["support"]),
            },
            "spam": {
                "precision": round(float(report["spam"]["precision"]) * 100, 1),
                "recall": round(float(report["spam"]["recall"]) * 100, 1),
                "f1Score": round(float(report["spam"]["f1-score"]) * 100, 1),
                "support": int(report["spam"]["support"]),
            },
            "weightedAvg": {
                "precision": round(float(report["weighted avg"]["precision"]) * 100, 1),
                "recall": round(float(report["weighted avg"]["recall"]) * 100, 1),
                "f1Score": round(float(report["weighted avg"]["f1-score"]) * 100, 1),
                "support": int(report["weighted avg"]["support"]),
            },
        },
        "trainedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    joblib.dump(vectorizer, VECTORIZER_PATH)
    joblib.dump(nb_model, NB_MODEL_PATH)
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return metrics


if __name__ == "__main__":
    print("Training SMS GUARD Multinomial Naive Bayes model...")
    result = train_and_save()
    print(
        f"Training complete! Accuracy: {result['metrics']['accuracy']}% | "
        f"Precision: {result['metrics']['precision']}% | "
        f"Recall: {result['metrics']['recall']}% | "
        f"F1: {result['metrics']['f1Score']}%"
    )
    print(f"Confusion Matrix: {result['confusionMatrix']}")
