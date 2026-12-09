"""Text preprocessing and dataset normalization utilities for SMS SHIELD."""

import re
from typing import Dict, Tuple
import pandas as pd

# Supported (label_col, message_col) column mappings (lowercase comparison)
SUPPORTED_COLUMN_PAIRS = [
    ("v1", "v2"),
    ("label", "message"),
    ("category", "text"),
    ("class", "sms"),
    ("type", "message"),
    ("target", "text"),
    ("spam", "text"),
    ("label", "text"),
    ("category", "message"),
]

LABEL_MAPPING = {
    "spam": "spam",
    "1": "spam",
    "ham": "ham",
    "0": "ham",
    "legitimate": "ham",
    "not spam": "ham",
}


def preprocess_text(text: str) -> str:
    """Clean and normalize an SMS message while preserving key spam signals.

    Keeps numbers, currency symbols, URLs, and exclamation marks because they
    carry strong predictive signal for spam classification.
    """
    if text is None:
        return ""
    if not isinstance(text, str):
        text = str(text)

    # Lowercase and normalize whitespace/control characters
    cleaned = text.lower()
    cleaned = re.sub(r"[\r\n\t]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def detect_columns(df: pd.DataFrame) -> Tuple[str, str]:
    """Detect the label and message columns from supported naming conventions."""
    lower_to_actual: Dict[str, str] = {
        str(col).strip().lower(): col for col in df.columns
    }

    for label_key, msg_key in SUPPORTED_COLUMN_PAIRS:
        if label_key in lower_to_actual and msg_key in lower_to_actual:
            return lower_to_actual[label_key], lower_to_actual[msg_key]

    raise ValueError(
        "Could not detect required columns. Supported column pairs include: "
        "v1/v2, label/message, category/text, or class/sms."
    )


def validate_and_normalize_dataframe(
    df: pd.DataFrame,
) -> Tuple[pd.DataFrame, Dict[str, int]]:
    """Validate, clean, and normalize a raw SMS dataset DataFrame.

    Returns:
        (normalized_df, summary_stats)
    """
    if df is None or df.empty:
        raise ValueError("Dataset is empty.")

    label_col, msg_col = detect_columns(df)
    raw_count = int(len(df))

    work = df[[label_col, msg_col]].copy()
    work.columns = ["label", "message"]

    # Drop null values
    work = work.dropna(subset=["label", "message"])

    # Convert to strings and trim
    work["label"] = work["label"].astype(str).str.strip().str.lower()
    work["message"] = work["message"].astype(str).str.strip()

    # Remove empty messages
    work = work[work["message"].str.len() > 0]
    after_empty_count = int(len(work))
    empty_removed = raw_count - after_empty_count

    if work.empty:
        raise ValueError("No non-empty SMS records found in the dataset.")

    # Map and validate labels
    work["label"] = work["label"].map(LABEL_MAPPING)
    invalid_labels = int(work["label"].isna().sum())
    if invalid_labels > 0:
        raise ValueError(
            f"Dataset contains {invalid_labels} row(s) with unrecognized labels. "
            "Allowed labels: spam, ham (or 1/0, legitimate)."
        )

    # Create cleaned text column for deduplication & modeling
    work["clean_message"] = work["message"].apply(preprocess_text)
    work = work[work["clean_message"].str.len() > 0]

    # Remove exact duplicate (label, message) rows
    before_dedup = int(len(work))
    work = work.drop_duplicates(subset=["label", "message"]).reset_index(drop=True)
    duplicates_removed = before_dedup - int(len(work))

    spam_count = int((work["label"] == "spam").sum())
    ham_count = int((work["label"] == "ham").sum())

    if len(work) < 20:
        raise ValueError(
            f"Dataset has only {len(work)} valid unique records. At least 20 records are required."
        )
    if spam_count < 5 or ham_count < 5:
        raise ValueError(
            f"Dataset must contain at least 5 spam and 5 ham records (found {spam_count} spam, {ham_count} ham)."
        )

    stats = {
        "raw_records": raw_count,
        "empty_or_null_removed": empty_removed,
        "duplicates_removed": duplicates_removed,
        "total_records": int(len(work)),
        "spam_records": spam_count,
        "ham_records": ham_count,
    }
    return work, stats
