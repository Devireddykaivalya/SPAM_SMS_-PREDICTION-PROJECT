@echo off
title SMS SHIELD - Backend Server
cd /d "%~dp0backend"

if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Python virtual environment not found in backend\venv.
    echo Run: python -m venv venv ^&^& venv\Scripts\activate ^&^& pip install -r requirements.txt
    pause
    exit /b 1
)

if not exist "models\spam_classifier_pipeline.joblib" (
    echo [INFO] Trained model not found. Downloading dataset and training Multinomial Naive Bayes...
    "venv\Scripts\python.exe" train_model.py
)

echo [INFO] Starting Flask API on http://127.0.0.1:5000 ...
"venv\Scripts\python.exe" app.py
pause
