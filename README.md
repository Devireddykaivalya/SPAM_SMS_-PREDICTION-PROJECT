# SMS SHIELD — Spam SMS Classifier Using Naive Bayes

## Abstract
**SMS SHIELD** is a full-stack machine learning web application designed to detect and classify Short Message Service (SMS) texts as **SPAM** or **HAM (Legitimate)** using the **Multinomial Naive Bayes** algorithm. Developed as a clean, well-documented Computer Science & Engineering academic project, it combines a React + Vite analytics dashboard, a Python Flask REST API, a Scikit-learn `TfidfVectorizer` + `MultinomialNB` pipeline trained on the UCI SMS Spam Collection dataset, and a persistent SQLite database.

---

## Project Overview
Unsolicited promotional texts and SMS phishing ("smishing") attacks pose serious security risks to mobile users. SMS SHIELD provides:
- Real-time SMS classification powered by a genuine trained Multinomial Naive Bayes model.
- Probability scores (`Spam %`, `Ham %`, `Confidence %`) and human-readable explanations highlighting key contributing words and spam signals.
- Persistent SQLite prediction history with search, label/date filtering, sorting, CSV export, and confirmed deletion.
- Interactive Dataset Explorer with UCI SMS Spam Collection inspection and a safe CSV upload + confirmation retraining workflow.
- Educational Naive Bayes walkthrough, live model evaluation metrics (Accuracy, Precision, Recall, F1-score, Confusion Matrix), linguistic analytics, full project documentation, and system diagnostics.

---

## Features (9 Dashboard Pages)
1. **Overview Dashboard** — Live SQLite statistics, Spam vs Ham distribution, prediction activity over time, recent predictions, and quick actions.
2. **SMS Detection** — Interactive classification form with character counter, sample test messages, real-time Naive Bayes prediction, confidence bars, and feature-level explanation.
3. **Prediction History** — Searchable, filterable, paginated history stored in SQLite, with CSV export and confirmed clearing.
4. **Dataset Explorer** — Dataset provenance, class balance chart, searchable preview table, and safe custom CSV upload & confirmed retraining.
5. **Naive Bayes Algorithm** — Beginner-friendly explanation of Bayes' Theorem, priors, likelihoods, Laplace smoothing, TF-IDF, and classification workflow.
6. **Model Performance** — Actual evaluation metrics, confusion matrix (`TN`, `FP`, `FN`, `TP`), and Scikit-learn classification report computed on a held-out 20% stratified test split.
7. **SMS Analytics** — Dataset-level distributions (message length bins, top spam/ham words, spam indicator prevalence) separated cleanly from live user prediction trends.
8. **Project Documentation** — Complete 22-section academic report with system architecture and prediction flow diagrams.
9. **Settings & Diagnostics** — Live backend, model, database, and dataset health checks, sidebar layout toggle, and history management.

---

## Technologies Used
- **Frontend:** React 18, Vite, React Router DOM, Axios, Recharts, Lucide React, CSS3
- **Backend:** Python, Flask, Flask-CORS
- **Machine Learning:** Scikit-learn (`TfidfVectorizer`, `MultinomialNB`, `Pipeline`), Pandas, NumPy, Joblib
- **Database:** SQLite (`sqlite3`)
- **Testing:** Pytest, Vite production build verification

---

## Folder Structure
```text
SPAM SMS PROJECT/
├── backend/
│   ├── app.py                  # Flask REST API entry point
│   ├── config.py               # Paths, ML hyperparameters, and security limits
│   ├── preprocessing.py        # Text cleaning and dataset schema validation
│   ├── train_model.py          # UCI dataset downloader, training, and artifact saving
│   ├── predict.py              # ModelManager loader, predict_proba, and explanation builder
│   ├── evaluation.py           # Accuracy, precision, recall, F1, confusion matrix
│   ├── analytics.py            # Dataset & prediction history analytics
│   ├── database.py             # SQLite initialization and parameterized queries
│   ├── requirements.txt        # Python dependencies
│   ├── dataset/                # UCI CSV, raw file, and active dataset metadata
│   ├── models/                 # Saved .joblib pipeline, model_metadata.json, analytics_cache.json
│   ├── instance/               # SQLite database (sms_shield.db)
│   └── tests/                  # Pytest unit and integration tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Proxies /api to http://127.0.0.1:5000
│   └── src/
│       ├── components/         # Sidebar, Header, StatCard, ChartCard, Badges, States
│       ├── pages/              # All 9 dashboard pages
│       ├── services/api.js     # Centralized Axios REST client
│       ├── styles/global.css   # Design system variables & responsive layout
│       ├── App.jsx
│       └── main.jsx
├── start_backend.bat           # Windows launcher for Flask backend
├── start_frontend.bat          # Windows launcher for React frontend
├── .gitignore
└── README.md
```

---

## System & Installation Requirements
- **OS:** Windows 10/11 (or macOS/Linux)
- **Python:** Python 3.10+ (tested on Python 3.14.3)
- **Node.js:** Node.js 18+ and npm (tested on Node v24.18.0 / npm 11.16.0)
- **Internet:** Required once for installing dependencies and downloading the UCI dataset (or upload a CSV dataset manually via Dataset Explorer).

---

## Setup & Installation

### 1. Backend Setup (PowerShell)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python train_model.py
python app.py
```

### 1b. Backend Setup (Windows CMD)
```cmd
cd backend
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt
python train_model.py
python app.py
```

> **Note:** Running `python train_model.py` automatically downloads the UCI SMS Spam Collection dataset (if not already present), preprocesses it, trains the Multinomial Naive Bayes pipeline, evaluates it on a 20% stratified test split, and saves artifacts under `backend/models/`. The SQLite database (`backend/instance/sms_shield.db`) is created automatically when `app.py` starts.

### 2. Frontend Setup (New Terminal)
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Quick Start Using Windows Batch Scripts
Double-click `start_backend.bat` first, then double-click `start_frontend.bat`.

---

## API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend, model, database, and dataset health status |
| `POST` | `/api/predict` | Classify JSON `{"message": "..."}` and save to SQLite |
| `GET` | `/api/stats` | Overview stats, recent predictions, and daily activity |
| `GET` | `/api/history` | Paginated prediction history (`search`, `label`, `sort`, `date_from`, `date_to`, `export=csv`) |
| `DELETE` | `/api/history?confirm=true` | Clear all prediction history (requires confirmation) |
| `GET` | `/api/dataset/info` | Active and staged dataset metadata |
| `GET` | `/api/dataset/preview` | Searchable, paginated dataset rows |
| `POST` | `/api/dataset/upload` | Validate and stage a `.csv` dataset safely |
| `POST` | `/api/model/train` | Retrain model on `staged` or `active` dataset (requires `{"confirm": true}`) |
| `GET` | `/api/model/performance` | Actual evaluation metrics, confusion matrix, and classification report |
| `GET` | `/api/analytics` | Separated dataset analytics and user prediction trends |

---

## Testing Instructions

### Run Backend Pytest Suite
```powershell
backend\venv\Scripts\python.exe -m pytest backend\tests -v
```

### Verify Frontend Production Build
```powershell
cd frontend
npm run build
```

---

## Common Errors & Solutions
- **Cannot connect to backend (`Network Error`):** Ensure Flask is running on `http://127.0.0.1:5000` before using the dashboard.
- **Model not trained (`503` on `/api/predict`):** Run `python train_model.py` inside `backend/` or upload a valid CSV dataset in Dataset Explorer and confirm training.
- **PowerShell execution policy blocks `Activate.ps1`:** Run `backend\venv\Scripts\python.exe app.py` directly or use `start_backend.bat`.
- **UCI dataset download fails offline:** Use the **Dataset Explorer** page to upload any local labeled CSV file (`v1/v2` or `label/message`).

---

## Future Enhancements
- Multi-language SMS classification support.
- Batch CSV message scoring and downloadable threat reports.
- Comparison mode benchmarking Naive Bayes against Logistic Regression and Linear SVM.
