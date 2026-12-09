"""Model evaluation utilities for SMS SHIELD."""

import json
import os
from typing import Any, Dict, Optional

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)

from config import METADATA_PATH


def evaluate_model(y_true, y_pred, class_labels=("ham", "spam")) -> Dict[str, Any]:
    """Compute classification metrics and confusion matrix on held-out test data."""
    y_true_arr = np.asarray(y_true)
    y_pred_arr = np.asarray(y_pred)

    accuracy = float(accuracy_score(y_true_arr, y_pred_arr))
    precision = float(
        precision_score(y_true_arr, y_pred_arr, pos_label="spam", zero_division=0)
    )
    recall = float(
        recall_score(y_true_arr, y_pred_arr, pos_label="spam", zero_division=0)
    )
    f1 = float(
        f1_score(y_true_arr, y_pred_arr, pos_label="spam", zero_division=0)
    )

    # Confusion matrix ordered as [["ham", "spam"]] -> [[TN, FP], [FN, TP]]
    cm = confusion_matrix(y_true_arr, y_pred_arr, labels=list(class_labels))
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    report = classification_report(
        y_true_arr,
        y_pred_arr,
        labels=list(class_labels),
        output_dict=True,
        zero_division=0,
    )

    # Format classification report cleanly
    formatted_report = {}
    for key, val in report.items():
        if isinstance(val, dict):
            formatted_report[key] = {
                "precision": round(float(val.get("precision", 0.0)), 4),
                "recall": round(float(val.get("recall", 0.0)), 4),
                "f1_score": round(float(val.get("f1-score", 0.0)), 4),
                "support": int(val.get("support", 0)),
            }
        else:
            formatted_report[key] = round(float(val), 4)

    return {
        "accuracy": round(accuracy, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
        "confusion_matrix": {
            "labels": ["ham", "spam"],
            "matrix": [[tn, fp], [fn, tp]],
            "true_negative": tn,
            "false_positive": fp,
            "false_negative": fn,
            "true_positive": tp,
        },
        "classification_report": formatted_report,
    }


def load_model_metadata(metadata_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Load persisted model metadata JSON if available and valid."""
    target = metadata_path or METADATA_PATH
    if not os.path.exists(target):
        return None
    try:
        with open(target, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None
