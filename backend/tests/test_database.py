"""Unit tests for SQLite database operations."""

from database import (
    check_db_health,
    clear_predictions,
    get_prediction_stats,
    get_predictions,
    init_db,
    insert_prediction,
)


def test_database_insert_query_and_clear(tmp_path):
    db_path = str(tmp_path / "unit.db")
    init_db(db_path)

    health = check_db_health(db_path)
    assert health["connected"] is True
    assert health["total_records"] == 0

    rec1 = insert_prediction("Win free cash now!", "SPAM", 0.92, 0.08, 0.92, db_path)
    rec2 = insert_prediction("See you at library", "HAM", 0.05, 0.95, 0.95, db_path)
    assert rec1["prediction_id"] != rec2["prediction_id"]

    # Search and label filter
    spam_only = get_predictions(label="SPAM", db_path=db_path)
    assert spam_only["total"] == 1
    assert spam_only["items"][0]["predicted_label"] == "SPAM"

    search_hit = get_predictions(search="library", db_path=db_path)
    assert search_hit["total"] == 1
    assert search_hit["items"][0]["predicted_label"] == "HAM"

    stats = get_prediction_stats(db_path)
    assert stats["total_sms_analyzed"] == 2
    assert stats["total_spam"] == 1
    assert stats["total_ham"] == 1

    deleted = clear_predictions(db_path)
    assert deleted == 2
    assert get_prediction_stats(db_path)["total_sms_analyzed"] == 0
