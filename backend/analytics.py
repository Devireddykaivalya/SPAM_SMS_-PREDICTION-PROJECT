"""Dataset and prediction analytics computation for SMS SHIELD."""

import json
import os
import re
from collections import Counter
from typing import Any, Dict, List, Optional

import pandas as pd
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

from config import ANALYTICS_CACHE_PATH
from database import get_prediction_stats

# Minimal additional SMS contractions/fillers to keep top word charts informative
EXTRA_STOPWORDS = {
    "u", "ur", "2", "4", "im", "i'm", "dont", "don't", "lt", "gt", "amp",
    "ok", "ill", "just", "got", "lor", "wat", "da", "wan", "nah",
}
STOPWORDS = set(ENGLISH_STOP_WORDS) | EXTRA_STOPWORDS


def _tokenize_for_frequency(text: str) -> List[str]:
    tokens = re.findall(r"[a-zA-Z]{2,}", str(text).lower())
    return [t for t in tokens if t not in STOPWORDS]


def compute_dataset_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute analytics strictly from the loaded SMS dataset."""
    spam_df = df[df["label"] == "spam"]
    ham_df = df[df["label"] == "ham"]

    spam_count = int(len(spam_df))
    ham_count = int(len(ham_df))
    total_count = int(len(df))

    # 1. Message length distribution (character count bins)
    lengths = df["message"].astype(str).str.len()
    bins = [
        ("0-40", 0, 40),
        ("41-80", 41, 80),
        ("81-120", 81, 120),
        ("121-160", 121, 160),
        ("161+", 161, 100000),
    ]
    length_distribution = []
    for label, low, high in bins:
        in_bin = (lengths >= low) & (lengths <= high)
        length_distribution.append(
            {
                "range": label,
                "spam": int((in_bin & (df["label"] == "spam")).sum()),
                "ham": int((in_bin & (df["label"] == "ham")).sum()),
            }
        )

    # 2. Average message lengths
    avg_spam_len = round(float(spam_df["message"].str.len().mean()), 1) if spam_count else 0.0
    avg_ham_len = round(float(ham_df["message"].str.len().mean()), 1) if ham_count else 0.0

    # 3. Most frequent words in spam and ham
    spam_counter: Counter = Counter()
    for msg in spam_df["message"]:
        spam_counter.update(_tokenize_for_frequency(msg))

    ham_counter: Counter = Counter()
    for msg in ham_df["message"]:
        ham_counter.update(_tokenize_for_frequency(msg))

    top_spam_words = [
        {"word": word, "count": int(count)}
        for word, count in spam_counter.most_common(12)
    ]
    top_ham_words = [
        {"word": word, "count": int(count)}
        for word, count in ham_counter.most_common(12)
    ]

    # 4. Common spam indicators (% prevalence in spam vs ham)
    indicator_patterns = [
        ("Contains Numbers / Digits", r"\d"),
        ("Currency Symbols (£ / $ / € / ₹)", r"[£$€₹]"),
        ("URLs / Web Links", r"(?:https?://|www\.|\.com\b|\.co\.uk\b)"),
        ("Exclamation Marks (!)", r"!"),
        ("Call-to-Action (call/txt/reply/claim)", r"\b(?:call|txt|text|reply|claim|won|win|free|prize|urgent)\b"),
        ("Long Phone / Shortcode (5+ digits)", r"\b\d{5,}\b"),
    ]
    spam_indicators = []
    for indicator_name, pattern in indicator_patterns:
        spam_hits = int(spam_df["message"].str.contains(pattern, case=False, regex=True).sum()) if spam_count else 0
        ham_hits = int(ham_df["message"].str.contains(pattern, case=False, regex=True).sum()) if ham_count else 0
        spam_indicators.append(
            {
                "indicator": indicator_name,
                "spam_percentage": round((spam_hits / spam_count) * 100, 1) if spam_count else 0.0,
                "ham_percentage": round((ham_hits / ham_count) * 100, 1) if ham_count else 0.0,
                "spam_count": spam_hits,
                "ham_count": ham_hits,
            }
        )

    return {
        "source": "training_dataset",
        "distribution": {
            "total": total_count,
            "spam": spam_count,
            "ham": ham_count,
        },
        "average_length": {
            "spam": avg_spam_len,
            "ham": avg_ham_len,
        },
        "length_distribution": length_distribution,
        "top_spam_words": top_spam_words,
        "top_ham_words": top_ham_words,
        "spam_indicators": spam_indicators,
    }


def load_dataset_analytics(cache_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Load precomputed dataset analytics JSON."""
    target = cache_path or ANALYTICS_CACHE_PATH
    if not os.path.exists(target):
        return None
    try:
        with open(target, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def get_combined_analytics(
    cache_path: Optional[str] = None,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    """Return clearly separated dataset analytics and live prediction history analytics."""
    dataset_analytics = load_dataset_analytics(cache_path)
    prediction_stats = get_prediction_stats(db_path)

    return {
        "dataset_analytics": dataset_analytics,
        "prediction_analytics": {
            "source": "user_prediction_history",
            "total_predictions": prediction_stats["total_sms_analyzed"],
            "total_spam": prediction_stats["total_spam"],
            "total_ham": prediction_stats["total_ham"],
            "activity_over_time": prediction_stats["activity_over_time"],
        },
    }
