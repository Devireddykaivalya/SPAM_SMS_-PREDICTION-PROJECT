"""SQLite database management for SMS SHIELD prediction history."""

import sqlite3
from datetime import datetime, timezone
from math import ceil
from typing import Any, Dict, List, Optional

from config import DATABASE_PATH


def get_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    """Open a SQLite connection with row dictionary access."""
    target = db_path or DATABASE_PATH
    conn = sqlite3.connect(target)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Optional[str] = None) -> None:
    """Create the predictions table if it does not already exist."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message TEXT NOT NULL,
                predicted_label TEXT NOT NULL,
                spam_probability REAL NOT NULL,
                ham_probability REAL NOT NULL,
                confidence REAL NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_predictions_created_at
            ON predictions (created_at)
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_predictions_label
            ON predictions (predicted_label)
            """
        )
        conn.commit()


def insert_prediction(
    message: str,
    predicted_label: str,
    spam_probability: float,
    ham_probability: float,
    confidence: float,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    """Persist a single SMS prediction record and return its id and timestamp."""
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO predictions (
                message, predicted_label, spam_probability,
                ham_probability, confidence, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                message,
                predicted_label,
                round(float(spam_probability), 6),
                round(float(ham_probability), 6),
                round(float(confidence), 6),
                created_at,
            ),
        )
        conn.commit()
        return {"prediction_id": cursor.lastrowid, "timestamp": created_at}


def _build_filter_clause(
    search: str = "",
    label: str = "ALL",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> tuple:
    clauses: List[str] = []
    params: List[Any] = []

    if search and search.strip():
        clauses.append("LOWER(message) LIKE ?")
        params.append(f"%{search.strip().lower()}%")

    normalized_label = (label or "ALL").strip().upper()
    if normalized_label in ("SPAM", "HAM"):
        clauses.append("UPPER(predicted_label) = ?")
        params.append(normalized_label)

    if date_from and date_from.strip():
        clauses.append("substr(created_at, 1, 10) >= ?")
        params.append(date_from.strip()[:10])

    if date_to and date_to.strip():
        clauses.append("substr(created_at, 1, 10) <= ?")
        params.append(date_to.strip()[:10])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params


def get_predictions(
    search: str = "",
    label: str = "ALL",
    sort: str = "newest",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    per_page: int = 15,
    db_path: Optional[str] = None,
) -> Dict[str, Any]:
    """Query paginated prediction history with optional search, label, and date filters."""
    page = max(1, int(page))
    per_page = max(1, min(100, int(per_page)))
    order_dir = "ASC" if str(sort).lower() == "oldest" else "DESC"

    where_sql, params = _build_filter_clause(search, label, date_from, date_to)

    with get_connection(db_path) as conn:
        total = conn.execute(
            f"SELECT COUNT(*) AS cnt FROM predictions {where_sql}", params
        ).fetchone()["cnt"]

        offset = (page - 1) * per_page
        rows = conn.execute(
            f"""
            SELECT id, message, predicted_label, spam_probability,
                   ham_probability, confidence, created_at
            FROM predictions
            {where_sql}
            ORDER BY created_at {order_dir}, id {order_dir}
            LIMIT ? OFFSET ?
            """,
            params + [per_page, offset],
        ).fetchall()

    items = [dict(row) for row in rows]
    total_pages = max(1, ceil(total / per_page)) if total > 0 else 1

    return {
        "items": items,
        "total": int(total),
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
    }


def get_all_predictions_for_export(
    search: str = "",
    label: str = "ALL",
    sort: str = "newest",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db_path: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Fetch all matching prediction rows for CSV export."""
    order_dir = "ASC" if str(sort).lower() == "oldest" else "DESC"
    where_sql, params = _build_filter_clause(search, label, date_from, date_to)

    with get_connection(db_path) as conn:
        rows = conn.execute(
            f"""
            SELECT id, message, predicted_label, spam_probability,
                   ham_probability, confidence, created_at
            FROM predictions
            {where_sql}
            ORDER BY created_at {order_dir}, id {order_dir}
            """,
            params,
        ).fetchall()

    return [dict(row) for row in rows]


def get_prediction_stats(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Compute aggregate statistics, recent predictions, and daily activity."""
    with get_connection(db_path) as conn:
        counts = conn.execute(
            """
            SELECT
                COUNT(*) AS total_sms_analyzed,
                COALESCE(SUM(CASE WHEN UPPER(predicted_label) = 'SPAM' THEN 1 ELSE 0 END), 0) AS total_spam,
                COALESCE(SUM(CASE WHEN UPPER(predicted_label) = 'HAM' THEN 1 ELSE 0 END), 0) AS total_ham
            FROM predictions
            """
        ).fetchone()

        recent_rows = conn.execute(
            """
            SELECT id, message, predicted_label, spam_probability,
                   ham_probability, confidence, created_at
            FROM predictions
            ORDER BY created_at DESC, id DESC
            LIMIT 8
            """
        ).fetchall()

        activity_rows = conn.execute(
            """
            SELECT
                substr(created_at, 1, 10) AS date,
                COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN UPPER(predicted_label) = 'SPAM' THEN 1 ELSE 0 END), 0) AS spam,
                COALESCE(SUM(CASE WHEN UPPER(predicted_label) = 'HAM' THEN 1 ELSE 0 END), 0) AS ham
            FROM predictions
            GROUP BY substr(created_at, 1, 10)
            ORDER BY date ASC
            LIMIT 30
            """
        ).fetchall()

    return {
        "total_sms_analyzed": int(counts["total_sms_analyzed"]),
        "total_spam": int(counts["total_spam"]),
        "total_ham": int(counts["total_ham"]),
        "recent_predictions": [dict(r) for r in recent_rows],
        "activity_over_time": [dict(r) for r in activity_rows],
    }


def clear_predictions(db_path: Optional[str] = None) -> int:
    """Delete all saved prediction records and return deleted row count."""
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM predictions")
        conn.commit()
        return int(cursor.rowcount)


def check_db_health(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Verify SQLite connectivity and return table record count."""
    try:
        with get_connection(db_path) as conn:
            row = conn.execute("SELECT COUNT(*) AS cnt FROM predictions").fetchone()
            return {
                "connected": True,
                "total_records": int(row["cnt"]),
            }
    except Exception as exc:
        return {
            "connected": False,
            "total_records": 0,
            "error": str(exc),
        }
