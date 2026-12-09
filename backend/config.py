"""Application configuration for SMS SHIELD backend."""

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
MODELS_DIR = os.path.join(BASE_DIR, "models")
INSTANCE_DIR = os.path.join(BASE_DIR, "instance")

# Ensure core directories exist
for _dir in (DATASET_DIR, MODELS_DIR, INSTANCE_DIR):
    os.makedirs(_dir, exist_ok=True)

# Database path
DATABASE_PATH = os.path.join(INSTANCE_DIR, "sms_shield.db")

# Model & artifact paths
MODEL_PATH = os.path.join(MODELS_DIR, "spam_classifier_pipeline.joblib")
METADATA_PATH = os.path.join(MODELS_DIR, "model_metadata.json")
ANALYTICS_CACHE_PATH = os.path.join(MODELS_DIR, "analytics_cache.json")

# Dataset paths
DEFAULT_DATASET_CSV = os.path.join(DATASET_DIR, "sms_spam_collection.csv")
ACTIVE_DATASET_INFO_PATH = os.path.join(DATASET_DIR, "active_dataset.json")
STAGED_DATASET_CSV = os.path.join(DATASET_DIR, "staged_upload.csv")
STAGED_DATASET_INFO_PATH = os.path.join(DATASET_DIR, "staged_dataset.json")

# UCI SMS Spam Collection official source
UCI_DATASET_ZIP_URL = (
    "https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip"
)
UCI_DATASET_PAGE_URL = "https://archive.ics.uci.edu/dataset/228/sms+spam+collection"

# Machine learning parameters
RANDOM_STATE = 42
TEST_SIZE = 0.2
LAPLACE_ALPHA = 0.5  # Tuned Laplace/Lidstone smoothing for MultinomialNB

# Input & upload limits
MAX_MESSAGE_LENGTH = 2000
MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {"csv"}

# Application metadata
APP_NAME = "SMS SHIELD"
APP_VERSION = "1.0.0"

# CORS origins for local React/Vite development
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
