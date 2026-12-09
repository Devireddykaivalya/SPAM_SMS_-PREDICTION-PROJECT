"""Database layer for SMS GUARD with MySQL connection pool & automatic SQLite fallback."""

import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone
from math import ceil
from typing import Any, Dict, List, Optional

try:
    from mysql.connector import pooling
except ImportError:
    pooling = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
INSTANCE_DIR = os.path.join(BASE_DIR, "instance")
os.makedirs(INSTANCE_DIR, exist_ok=True)
SQLITE_FALLBACK_PATH = os.path.join(INSTANCE_DIR, "sms_guard_fallback.db")

DEFAULT_SETTINGS = {
    "spamThreshold": 50,
    "sensitivityMode": "Balanced",
    "preprocessing": {
        "lowercaseNormalization": True,
        "urlPhoneTagging": True,
        "punctuationRemoval": True,
        "stopwordFiltering": False,
    },
    "customKeywords": ["kyc", "lottery", "claim now"],
    "behavior": {
        "autoSaveHistory": False,
        "showExplainabilityByDefault": True,
        "defaultAnalyticsRange": "30d",
    },
}


def build_initial_history() -> List[Dict[str, Any]]:
    """Return the 12 realistic seed records (MSG-1024 down to MSG-1013)."""
    now = datetime.now(timezone.utc)

    def ts(days_ago: int, hours: int = 10, mins: int = 15) -> str:
        dt = now - timedelta(days=days_ago)
        dt = dt.replace(hour=hours, minute=mins, second=0, microsecond=0)
        return dt.strftime("%Y-%m-%d %H:%M:%S")

    return [
        {
            "id": "MSG-1024",
            "message": "CONGRATULATIONS! You have been selected for a $1,000 Walmart Gift Card! Claim now at http://bit.ly/claim-prize-99 before midnight.",
            "result": "Spam",
            "spamProbability": 98.4,
            "hamProbability": 1.6,
            "confidence": 98.4,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "claim now", "score": 3.2},
                {"token": "congratulations", "score": 2.15},
                {"token": "prize", "score": 2.65},
                {"token": "URL detected", "score": 1.85},
            ],
            "date": ts(0, 9, 42),
        },
        {
            "id": "MSG-1023",
            "message": "Hey, are we still meeting at the CS lab at 3 PM to finalize our Naive Bayes presentation slides?",
            "result": "Ham",
            "spamProbability": 3.2,
            "hamProbability": 96.8,
            "confidence": 96.8,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "meeting", "score": -1.45},
                {"token": "lab", "score": -1.12},
                {"token": "slides", "score": -0.95},
            ],
            "date": ts(0, 8, 15),
        },
        {
            "id": "MSG-1022",
            "message": "URGENT: Your bank account KYC verification has expired! Update immediately at www.secure-kyc-update.com or account will be suspended.",
            "result": "Spam",
            "spamProbability": 96.9,
            "hamProbability": 3.1,
            "confidence": 96.9,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "kyc", "score": 3.2},
                {"token": "urgent", "score": 2.4},
                {"token": "account", "score": 1.65},
                {"token": "URL detected", "score": 1.85},
            ],
            "date": ts(1, 16, 20),
        },
        {
            "id": "MSG-1021",
            "message": "Mom asked if you can pick up groceries and milk on your way home from campus tonight.",
            "result": "Ham",
            "spamProbability": 2.1,
            "hamProbability": 97.9,
            "confidence": 97.9,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "mom", "score": -1.35},
                {"token": "home", "score": -1.2},
                {"token": "tonight", "score": -0.9},
            ],
            "date": ts(1, 13, 5),
        },
        {
            "id": "MSG-1020",
            "message": "FREE entry into our weekly cash lottery draw! Text WIN to 87121 now to win £2,000 guaranteed cash prize!",
            "result": "Spam",
            "spamProbability": 99.1,
            "hamProbability": 0.9,
            "confidence": 99.1,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "lottery", "score": 3.2},
                {"token": "free", "score": 2.35},
                {"token": "cash", "score": 2.45},
                {"token": "win", "score": 2.1},
            ],
            "date": ts(2, 19, 10),
        },
        {
            "id": "MSG-1019",
            "message": "Your Amazon package #4482 has been delivered and left at the front reception desk.",
            "result": "Ham",
            "spamProbability": 8.4,
            "hamProbability": 91.6,
            "confidence": 91.6,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "delivered", "score": -0.88},
                {"token": "desk", "score": -1.05},
            ],
            "date": ts(2, 11, 30),
        },
        {
            "id": "MSG-1018",
            "message": "WINNER! You won a brand new iPhone 15 Pro! Reply YES or call 09061234567 to claim your free reward today!",
            "result": "Spam",
            "spamProbability": 97.6,
            "hamProbability": 2.4,
            "confidence": 97.6,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "winner", "score": 2.5},
                {"token": "free", "score": 2.35},
                {"token": "claim", "score": 2.25},
                {"token": "Phone detected", "score": 1.75},
            ],
            "date": ts(3, 15, 45),
        },
        {
            "id": "MSG-1017",
            "message": "Thanks for sending the Scikit-learn documentation link. Let's review the confusion matrix together tomorrow morning.",
            "result": "Ham",
            "spamProbability": 4.5,
            "hamProbability": 95.5,
            "confidence": 95.5,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "thanks", "score": -1.4},
                {"token": "tomorrow", "score": -1.1},
            ],
            "date": ts(4, 10, 5),
        },
        {
            "id": "MSG-1016",
            "message": "Exclusive 90% OFF limited-time offer! Click http://promo-deals-vip.net to unlock free bonus credits now!",
            "result": "Spam",
            "spamProbability": 93.8,
            "hamProbability": 6.2,
            "confidence": 93.8,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "offer", "score": 1.95},
                {"token": "free", "score": 2.35},
                {"token": "URL detected", "score": 1.85},
            ],
            "date": ts(4, 9, 12),
        },
        {
            "id": "MSG-1015",
            "message": "Reminder: Your dental checkup appointment is confirmed for Friday at 10:30 AM with Dr. Patel.",
            "result": "Ham",
            "spamProbability": 5.8,
            "hamProbability": 94.2,
            "confidence": 94.2,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "appointment", "score": -1.25},
                {"token": "friday", "score": -1.05},
            ],
            "date": ts(5, 14, 50),
        },
        {
            "id": "MSG-1014",
            "message": "Hey, did you get a chance to push the latest Flask API routes to the repository before the deadline?",
            "result": "Ham",
            "spamProbability": 2.9,
            "hamProbability": 97.1,
            "confidence": 97.1,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "hey", "score": -1.3},
                {"token": "deadline", "score": -0.95},
            ],
            "date": ts(5, 12, 20),
        },
        {
            "id": "MSG-1013",
            "message": "Your mobile number won $500 cash bonus in the telecom lucky draw. Call +1-800-555-0199 immediately to claim now!",
            "result": "Spam",
            "spamProbability": 95.4,
            "hamProbability": 4.6,
            "confidence": 95.4,
            "thresholdUsed": 50.0,
            "tokens": [
                {"token": "claim now", "score": 3.2},
                {"token": "cash", "score": 2.45},
                {"token": "won", "score": 2.2},
                {"token": "Phone detected", "score": 1.75},
            ],
            "date": ts(6, 17, 5),
        },
    ]


class DatabaseManager:
    """Manages MySQL connection pool with graceful SQLite fallback when MySQL is unconfigured."""

    def __init__(self, sqlite_path: str = SQLITE_FALLBACK_PATH) -> None:
        self.sqlite_path = sqlite_path
        self.pool = None
        self.storage_mode = "sqlite_fallback"
        self._init_storage()

    def _init_storage(self) -> None:
        mysql_host = os.environ.get("MYSQL_HOST", "localhost")
        mysql_port = int(os.environ.get("MYSQL_PORT", "3306"))
        mysql_user = os.environ.get("MYSQL_USER", "root")
        mysql_password = os.environ.get("MYSQL_PASSWORD", "")
        mysql_db = os.environ.get("MYSQL_DATABASE", "sms_guard")

        if pooling is not None and os.environ.get("SMS_GUARD_FORCE_SQLITE") != "1":
            try:
                self.pool = pooling.MySQLConnectionPool(
                    pool_name="sms_guard_pool",
                    pool_size=5,
                    host=mysql_host,
                    port=mysql_port,
                    user=mysql_user,
                    password=mysql_password,
                    database=mysql_db,
                    connection_timeout=3,
                )
                # Probe connection
                conn = self.pool.get_connection()
                conn.close()
                self.storage_mode = "mysql"
                self._ensure_mysql_seed()
                return
            except Exception:
                self.pool = None

        self.storage_mode = "sqlite_fallback"
        self._init_sqlite()

    def _init_sqlite(self) -> None:
        with sqlite3.connect(self.sqlite_path) as conn:
            conn.row_factory = sqlite3.Row
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS sms_detections (
                    id TEXT PRIMARY KEY,
                    message_text TEXT NOT NULL,
                    prediction TEXT NOT NULL,
                    spam_probability REAL NOT NULL,
                    ham_probability REAL NOT NULL,
                    threshold_used REAL NOT NULL DEFAULT 50.0,
                    top_tokens_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS detection_settings (
                    id INTEGER PRIMARY KEY DEFAULT 1,
                    spam_threshold INTEGER NOT NULL DEFAULT 50,
                    sensitivity_mode TEXT NOT NULL DEFAULT 'Balanced',
                    preprocessing_json TEXT NOT NULL,
                    custom_keywords_json TEXT NOT NULL,
                    behavior_json TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            # Seed initial 12 detections only if empty on first creation
            cnt = conn.execute("SELECT COUNT(*) AS c FROM sms_detections").fetchone()["c"]
            if cnt == 0:
                for rec in build_initial_history():
                    conn.execute(
                        """
                        INSERT INTO sms_detections (
                            id, message_text, prediction, spam_probability,
                            ham_probability, threshold_used, top_tokens_json, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            rec["id"],
                            rec["message"],
                            rec["result"],
                            rec["spamProbability"],
                            rec["hamProbability"],
                            rec["thresholdUsed"],
                            json.dumps(rec["tokens"]),
                            rec["date"],
                        ),
                    )
            s_cnt = conn.execute("SELECT COUNT(*) AS c FROM detection_settings WHERE id = 1").fetchone()["c"]
            if s_cnt == 0:
                now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
                conn.execute(
                    """
                    INSERT INTO detection_settings (
                        id, spam_threshold, sensitivity_mode, preprocessing_json,
                        custom_keywords_json, behavior_json, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        1,
                        DEFAULT_SETTINGS["spamThreshold"],
                        DEFAULT_SETTINGS["sensitivityMode"],
                        json.dumps(DEFAULT_SETTINGS["preprocessing"]),
                        json.dumps(DEFAULT_SETTINGS["customKeywords"]),
                        json.dumps(DEFAULT_SETTINGS["behavior"]),
                        now_str,
                    ),
                )
            conn.commit()

    def _ensure_mysql_seed(self) -> None:
        conn = self.pool.get_connection()
        try:
            cur = conn.cursor(dictionary=True)
            cur.execute("SELECT COUNT(*) AS c FROM sms_detections")
            if cur.fetchone()["c"] == 0:
                for rec in build_initial_history():
                    cur.execute(
                        """
                        INSERT INTO sms_detections (
                            id, message_text, prediction, spam_probability,
                            ham_probability, threshold_used, top_tokens_json, created_at
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            rec["id"],
                            rec["message"],
                            rec["result"],
                            rec["spamProbability"],
                            rec["hamProbability"],
                            rec["thresholdUsed"],
                            json.dumps(rec["tokens"]),
                            rec["date"],
                        ),
                    )
            conn.commit()
            cur.close()
        finally:
            conn.close()

    def _row_to_detection(self, row: Dict[str, Any]) -> Dict[str, Any]:
        tokens_raw = row.get("top_tokens_json") or "[]"
        tokens = json.loads(tokens_raw) if isinstance(tokens_raw, str) else tokens_raw
        spam_p = float(row["spam_probability"])
        ham_p = float(row["ham_probability"])
        created = row["created_at"]
        if isinstance(created, datetime):
            created = created.strftime("%Y-%m-%d %H:%M:%S")
        return {
            "id": row["id"],
            "message": row["message_text"],
            "result": row["prediction"],
            "spamProbability": round(spam_p, 2),
            "hamProbability": round(ham_p, 2),
            "confidence": round(max(spam_p, ham_p), 2),
            "thresholdUsed": float(row.get("threshold_used", 50.0)),
            "tokens": tokens,
            "date": str(created),
        }

    def list_detections(
        self,
        search: str = "",
        result: str = "All",
        date: str = "",
        days: Optional[int] = None,
        page: int = 1,
        limit: int = 6,
    ) -> Dict[str, Any]:
        where_parts: List[str] = []
        params: List[Any] = []
        ph = "%s" if self.storage_mode == "mysql" else "?"

        if search and search.strip():
            where_parts.append(f"(LOWER(message_text) LIKE {ph} OR LOWER(id) LIKE {ph})")
            like_val = f"%{search.strip().lower()}%"
            params.extend([like_val, like_val])

        if result in ("Spam", "Ham"):
            where_parts.append(f"prediction = {ph}")
            params.append(result)

        if date and date.strip():
            if self.storage_mode == "mysql":
                where_parts.append(f"DATE(created_at) = {ph}")
            else:
                where_parts.append(f"substr(created_at, 1, 10) = {ph}")
            params.append(date.strip()[:10])

        if days and int(days) > 0:
            cutoff = (datetime.now(timezone.utc) - timedelta(days=int(days))).strftime(
                "%Y-%m-%d %H:%M:%S"
            )
            where_parts.append(f"created_at >= {ph}")
            params.append(cutoff)

        where_sql = f"WHERE {' AND '.join(where_parts)}" if where_parts else ""
        page = max(1, int(page))
        limit = max(1, min(100, int(limit)))
        offset = (page - 1) * limit

        if self.storage_mode == "mysql":
            conn = self.pool.get_connection()
            try:
                cur = conn.cursor(dictionary=True)
                cur.execute(f"SELECT COUNT(*) AS cnt FROM sms_detections {where_sql}", params)
                total = int(cur.fetchone()["cnt"])
                cur.execute(
                    f"""
                    SELECT * FROM sms_detections
                    {where_sql}
                    ORDER BY created_at DESC, id DESC
                    LIMIT %s OFFSET %s
                    """,
                    params + [limit, offset],
                )
                rows = cur.fetchall()
                cur.close()
            finally:
                conn.close()
        else:
            with sqlite3.connect(self.sqlite_path) as conn:
                conn.row_factory = sqlite3.Row
                total = int(
                    conn.execute(
                        f"SELECT COUNT(*) AS cnt FROM sms_detections {where_sql}", params
                    ).fetchone()["cnt"]
                )
                rows = [
                    dict(r)
                    for r in conn.execute(
                        f"""
                        SELECT * FROM sms_detections
                        {where_sql}
                        ORDER BY created_at DESC, id DESC
                        LIMIT ? OFFSET ?
                        """,
                        params + [limit, offset],
                    ).fetchall()
                ]

        items = [self._row_to_detection(r) for r in rows]
        total_pages = max(1, ceil(total / limit)) if total > 0 else 1
        return {
            "items": items,
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": total_pages,
        }

    def get_all_detections(self, days: Optional[int] = None) -> List[Dict[str, Any]]:
        return self.list_detections(days=days, page=1, limit=5000)["items"]

    def insert_detection(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        rec_id = payload.get("id") or f"MSG-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}"
        created_at = payload.get("date") or datetime.now(timezone.utc).strftime(
            "%Y-%m-%d %H:%M:%S"
        )
        tokens_json = json.dumps(payload.get("tokens", []))

        if self.storage_mode == "mysql":
            conn = self.pool.get_connection()
            try:
                cur = conn.cursor()
                cur.execute(
                    """
                    INSERT INTO sms_detections (
                        id, message_text, prediction, spam_probability,
                        ham_probability, threshold_used, top_tokens_json, created_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        rec_id,
                        payload["message"],
                        payload["result"],
                        float(payload["spamProbability"]),
                        float(payload["hamProbability"]),
                        float(payload.get("thresholdUsed", 50.0)),
                        tokens_json,
                        created_at,
                    ),
                )
                conn.commit()
                cur.close()
            finally:
                conn.close()
        else:
            with sqlite3.connect(self.sqlite_path) as conn:
                conn.execute(
                    """
                    INSERT OR REPLACE INTO sms_detections (
                        id, message_text, prediction, spam_probability,
                        ham_probability, threshold_used, top_tokens_json, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        rec_id,
                        payload["message"],
                        payload["result"],
                        float(payload["spamProbability"]),
                        float(payload["hamProbability"]),
                        float(payload.get("thresholdUsed", 50.0)),
                        tokens_json,
                        created_at,
                    ),
                )
                conn.commit()

        return {
            "id": rec_id,
            "message": payload["message"],
            "result": payload["result"],
            "spamProbability": float(payload["spamProbability"]),
            "hamProbability": float(payload["hamProbability"]),
            "confidence": round(
                max(float(payload["spamProbability"]), float(payload["hamProbability"])), 2
            ),
            "thresholdUsed": float(payload.get("thresholdUsed", 50.0)),
            "tokens": payload.get("tokens", []),
            "date": created_at,
        }

    def delete_detection(self, record_id: str) -> bool:
        if self.storage_mode == "mysql":
            conn = self.pool.get_connection()
            try:
                cur = conn.cursor()
                cur.execute("DELETE FROM sms_detections WHERE id = %s", (record_id,))
                conn.commit()
                deleted = cur.rowcount > 0
                cur.close()
                return deleted
            finally:
                conn.close()
        else:
            with sqlite3.connect(self.sqlite_path) as conn:
                cur = conn.execute("DELETE FROM sms_detections WHERE id = ?", (record_id,))
                conn.commit()
                return cur.rowcount > 0

    def get_settings(self) -> Dict[str, Any]:
        if self.storage_mode == "mysql":
            conn = self.pool.get_connection()
            try:
                cur = conn.cursor(dictionary=True)
                cur.execute("SELECT * FROM detection_settings WHERE id = 1")
                row = cur.fetchone()
                cur.close()
            finally:
                conn.close()
        else:
            with sqlite3.connect(self.sqlite_path) as conn:
                conn.row_factory = sqlite3.Row
                r = conn.execute("SELECT * FROM detection_settings WHERE id = 1").fetchone()
                row = dict(r) if r else None

        if not row:
            return dict(DEFAULT_SETTINGS)

        def parse_json(val, fallback):
            if isinstance(val, str):
                return json.loads(val)
            return val if val is not None else fallback

        return {
            "spamThreshold": int(row["spam_threshold"]),
            "sensitivityMode": str(row["sensitivity_mode"]),
            "preprocessing": parse_json(row["preprocessing_json"], DEFAULT_SETTINGS["preprocessing"]),
            "customKeywords": parse_json(row["custom_keywords_json"], DEFAULT_SETTINGS["customKeywords"]),
            "behavior": parse_json(row["behavior_json"], DEFAULT_SETTINGS["behavior"]),
        }

    def update_settings(self, settings: Dict[str, Any]) -> Dict[str, Any]:
        merged = {
            "spamThreshold": int(settings.get("spamThreshold", DEFAULT_SETTINGS["spamThreshold"])),
            "sensitivityMode": str(settings.get("sensitivityMode", DEFAULT_SETTINGS["sensitivityMode"])),
            "preprocessing": {
                **DEFAULT_SETTINGS["preprocessing"],
                **(settings.get("preprocessing") or {}),
            },
            "customKeywords": list(settings.get("customKeywords", DEFAULT_SETTINGS["customKeywords"])),
            "behavior": {
                **DEFAULT_SETTINGS["behavior"],
                **(settings.get("behavior") or {}),
            },
        }
        now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

        if self.storage_mode == "mysql":
            conn = self.pool.get_connection()
            try:
                cur = conn.cursor()
                cur.execute(
                    """
                    UPDATE detection_settings
                    SET spam_threshold = %s, sensitivity_mode = %s,
                        preprocessing_json = %s, custom_keywords_json = %s,
                        behavior_json = %s
                    WHERE id = 1
                    """,
                    (
                        merged["spamThreshold"],
                        merged["sensitivityMode"],
                        json.dumps(merged["preprocessing"]),
                        json.dumps(merged["customKeywords"]),
                        json.dumps(merged["behavior"]),
                    ),
                )
                conn.commit()
                cur.close()
            finally:
                conn.close()
        else:
            with sqlite3.connect(self.sqlite_path) as conn:
                conn.execute(
                    """
                    INSERT OR REPLACE INTO detection_settings (
                        id, spam_threshold, sensitivity_mode, preprocessing_json,
                        custom_keywords_json, behavior_json, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        1,
                        merged["spamThreshold"],
                        merged["sensitivityMode"],
                        json.dumps(merged["preprocessing"]),
                        json.dumps(merged["customKeywords"]),
                        json.dumps(merged["behavior"]),
                        now_str,
                    ),
                )
                conn.commit()

        return merged
