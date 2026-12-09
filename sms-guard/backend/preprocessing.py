"""Configurable text preprocessing and token helpers for SMS GUARD."""

import re
from typing import Any, Dict, List, Optional

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

DEFAULT_PREPROCESSING = {
    "lowercaseNormalization": True,
    "urlPhoneTagging": True,
    "punctuationRemoval": True,
    "stopwordFiltering": False,
}

URL_PATTERN = re.compile(
    r"(?:https?://\S+|www\.\S+|\b[a-zA-Z0-9.-]+\.(?:com|net|org|co\.uk|in|info|biz|ly)\S*)",
    re.IGNORECASE,
)
PHONE_PATTERN = re.compile(r"\b(?:\+?\d[\d\s-]{4,}\d|\d{5,})\b")


def detect_structural_flags(text: str) -> Dict[str, bool]:
    """Check whether raw SMS contains URLs or phone/shortcodes."""
    raw = str(text or "")
    return {
        "has_url": bool(URL_PATTERN.search(raw)),
        "has_phone": bool(PHONE_PATTERN.search(raw)),
    }


def preprocess_text(
    text: str, options: Optional[Dict[str, Any]] = None
) -> str:
    """Clean SMS text according to user-configured preprocessing flags."""
    opts = {**DEFAULT_PREPROCESSING, **(options or {})}
    result = str(text or "").strip()

    if opts.get("urlPhoneTagging", True):
        result = URL_PATTERN.sub(" __URL__ ", result)
        result = PHONE_PATTERN.sub(" __PHONE__ ", result)

    if opts.get("lowercaseNormalization", True):
        result = result.lower()

    if opts.get("punctuationRemoval", True):
        # Preserve underscore tokens __URL__ / __PHONE__ and alphanumeric words
        result = re.sub(r"[^\w\s]", " ", result)

    if opts.get("stopwordFiltering", False):
        tokens = result.split()
        tokens = [t for t in tokens if t.lower() not in ENGLISH_STOP_WORDS]
        result = " ".join(tokens)

    result = re.sub(r"\s+", " ", result).strip()
    return result


def match_custom_keywords(
    text: str, custom_keywords: Optional[List[str]]
) -> List[str]:
    """Return all custom keywords/phrases matched inside the message (case-insensitive)."""
    if not custom_keywords:
        return []
    lower_msg = str(text or "").lower()
    matched = []
    for kw in custom_keywords:
        clean_kw = str(kw or "").strip().lower()
        if not clean_kw:
            continue
        if " " in clean_kw:
            if clean_kw in lower_msg:
                matched.append(clean_kw)
        else:
            if re.search(rf"\b{re.escape(clean_kw)}\b", lower_msg):
                matched.append(clean_kw)
    return matched
