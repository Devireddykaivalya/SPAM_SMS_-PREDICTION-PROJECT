# SMS GUARD — Intelligent SMS Spam Detection Using Naive Bayes

## Project Layout
```text
sms-guard/
├── backend/
│   ├── app.py                 # Flask REST API + CORS
│   ├── train_model.py         # Scikit-learn TF-IDF + MultinomialNB training & evaluation
│   ├── preprocessing.py       # Configurable text cleaning & token feature helpers
│   ├── db.py                  # MySQL connection pool & queries (with automatic SQLite fallback)
│   ├── schema.sql             # MySQL tables for sms_detections & detection_settings
│   ├── requirements.txt       # Python dependencies
│   ├── model/                 # Saved vectorizer.pkl, nb_model.pkl, metrics.json
│   └── tests/                 # Pytest unit & API integration tests
└── frontend/
    ├── src/App.jsx            # Complete React UI & custom SVG charts
    ├── package.json
    └── vite.config.js         # Proxies /api to http://127.0.0.1:5000
```

## Setup & Running Locally

### 1. Backend
```powershell
cd sms-guard/backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
# Optional: initialize MySQL with schema.sql and set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
python train_model.py
python app.py
```

### 2. Frontend (New Terminal)
```powershell
cd sms-guard/frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.
