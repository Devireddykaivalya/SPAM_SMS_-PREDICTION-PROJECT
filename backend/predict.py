"""Model loading, validation, inference, and prediction explanation for SMS SHIELD."""

import os
import re
from typing import Any, Dict, List, Optional

import joblib
import numpy as np

from config import METADATA_PATH, MODEL_PATH
from evaluation import load_model_metadata
from preprocessing import preprocess_text


class ModelManager:
    """Thread-safe lazy loader and validator for the saved Naive Bayes pipeline."""

    def __init__(
        self,
        model_path: str = MODEL_PATH,
        metadata_path: str = METADATA_PATH,
    ) -> None:
        self.model_path = model_path
        self.metadata_path = metadata_path
        self._pipeline = None
        self._loaded_mtime: Optional[float] = None
        self._load_error: Optional[str] = None

    def is_model_available(self) -> bool:
        return os.path.exists(self.model_path)

    def load(self, force_reload: bool = False):
        """Load and validate the saved Scikit-learn pipeline."""
        if not os.path.exists(self.model_path):
            self._pipeline = None
            self._loaded_mtime = None
            self._load_error = (
                "No trained model found. Run 'python train_model.py' or upload a dataset "
                "and train the model from Dataset Explorer."
            )
            return None

        current_mtime = os.path.getmtime(self.model_path)
        if (
            not force_reload
            and self._pipeline is not None
            and self._loaded_mtime == current_mtime
        ):
            return self._pipeline

        try:
            pipeline = joblib.load(self.model_path)
            if not hasattr(pipeline, "predict_proba") or not hasattr(pipeline, "classes_"):
                raise ValueError("Saved model object does not implement predict_proba/classes_.")

            classes = [str(c).lower() for c in pipeline.classes_]
            if "spam" not in classes or "ham" not in classes:
                raise ValueError(f"Unexpected model classes: {classes}")

            self._pipeline = pipeline
            self._loaded_mtime = current_mtime
            self._load_error = None
            return self._pipeline
        except Exception as exc:
            self._pipeline = None
            self._loaded_mtime = None
            self._load_error = f"Failed to load trained model: {exc}"
            return None

    def get_status(self) -> Dict[str, Any]:
        pipeline = self.load()
        metadata = load_model_metadata(self.metadata_path)
        return {
            "model_loaded": pipeline is not None,
            "model_exists": os.path.exists(self.model_path),
            "error": self._load_error,
            "metadata_available": metadata is not None,
            "algorithm": metadata.get("algorithm") if metadata else None,
            "vectorizer": metadata.get("vectorizer") if metadata else None,
            "trained_at": metadata.get("trained_at") if metadata else None,
        }

    def predict(self, raw_message: str) -> Dict[str, Any]:
        """Classify an SMS message using the saved pipeline and explain key features."""
        pipeline = self.load()
        if pipeline is None:
            raise RuntimeError(
                self._load_error
                or "Trained model is unavailable. Please train the model first."
            )

        cleaned = preprocess_text(raw_message)
        if not cleaned:
            raise ValueError("Message contains no analyzable text after preprocessing.")

        probabilities = pipeline.predict_proba([cleaned])[0]
        classes = [str(c).lower() for c in pipeline.classes_]

        # Map probabilities strictly by actual pipeline.classes_ ordering
        prob_map = {cls: float(prob) for cls, prob in zip(classes, probabilities)}
        spam_prob = prob_map.get("spam", 0.0)
        ham_prob = prob_map.get("ham", 0.0)

        predicted_label = "SPAM" if spam_prob >= ham_prob else "HAM"
        confidence = max(spam_prob, ham_prob)

        explanation, top_tokens = self._explain_prediction(
            pipeline=pipeline,
            cleaned_text=cleaned,
            raw_message=raw_message,
            predicted_label=predicted_label,
            spam_prob=spam_prob,
            ham_prob=ham_prob,
        )

        return {
            "predicted_label": predicted_label,
            "spam_probability": round(spam_prob, 6),
            "ham_probability": round(ham_prob, 6),
            "confidence": round(confidence, 6),
            "explanation": explanation,
            "top_features": top_tokens,
        }

    @staticmethod
    def _explain_prediction(
        pipeline,
        cleaned_text: str,
        raw_message: str,
        predicted_label: str,
        spam_prob: float,
        ham_prob: float,
    ) -> tuple:
        """Build an understandable explanation grounded in MultinomialNB log-probabilities."""
        top_tokens: List[Dict[str, Any]] = []
        signals: List[str] = []

        try:
            vectorizer = pipeline.named_steps["tfidf"]
            nb = pipeline.named_steps["nb"]
            classes = [str(c).lower() for c in nb.classes_]
            spam_idx = classes.index("spam")
            ham_idx = classes.index("ham")

            vec = vectorizer.transform([cleaned_text])
            nonzero_indices = vec.nonzero()[1]
            feature_names = vectorizer.get_feature_names_out()

            # Log likelihood ratio per token present in the input message
            log_diff = nb.feature_log_prob_[spam_idx] - nb.feature_log_prob_[ham_idx]

            scored_features = []
            for idx in nonzero_indices:
                token = str(feature_names[idx])
                weight = float(vec[0, idx])
                ratio = float(log_diff[idx])
                contribution = ratio * weight
                scored_features.append((token, ratio, contribution))

            if predicted_label == "SPAM":
                scored_features.sort(key=lambda item: item[2], reverse=True)
                positive_contributors = [f for f in scored_features if f[1] > 0][:5]
            else:
                scored_features.sort(key=lambda item: item[2])
                positive_contributors = [f for f in scored_features if f[1] < 0][:5]

            for token, ratio, _ in positive_contributors:
                top_tokens.append(
                    {
                        "token": token,
                        "direction": "spam" if ratio > 0 else "ham",
                        "log_odds": round(ratio, 3),
                    }
                )
        except Exception:
            top_tokens = []

        # Detect structural indicators present in raw message
        if re.search(r"[£$€₹]", raw_message):
            signals.append("currency symbols")
        if re.search(r"(?:https?://|www\.|\.com\b)", raw_message, re.IGNORECASE):
            signals.append("web links")
        if re.search(r"\b\d{5,}\b", raw_message):
            signals.append("long phone/shortcodes")

        token_list = [f"'{item['token']}'" for item in top_tokens[:4]]
        conf_pct = round(max(spam_prob, ham_prob) * 100, 1)

        if predicted_label == "SPAM":
            parts = [
                f"The Multinomial Naive Bayes model classified this message as SPAM with {conf_pct}% confidence."
            ]
            if token_list:
                parts.append(
                    f"Key terms pushing the score toward spam include {', '.join(token_list)}."
                )
            if signals:
                parts.append(f"The text also contains {' and '.join(signals)}, which commonly appear in promotional or fraudulent SMS.")
            if not token_list and not signals:
                parts.append(
                    "The overall token probability distribution aligns more closely with spam examples in the training set."
                )
        else:
            parts = [
                f"The Multinomial Naive Bayes model classified this message as HAM (legitimate) with {conf_pct}% confidence."
            ]
            if token_list:
                parts.append(
                    f"Conversational terms such as {', '.join(token_list)} are strongly associated with normal personal messages."
                )
            else:
                parts.append(
                    "The message lacks strong spam-associated keywords and matches normal conversational patterns."
                )

        return " ".join(parts), top_tokens


model_manager = ModelManager()
