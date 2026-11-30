from __future__ import annotations

import sqlite3
from pathlib import Path
from threading import Lock

from app.config import settings
from app.schemas import ViolationEvent


class ViolationStore:
    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = Path(db_path or settings.sqlite_db_path)
        self._lock = Lock()
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.db_path.as_posix(), check_same_thread=False)

    def _init_db(self) -> None:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS violations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    student_id TEXT NOT NULL,
                    exam_id TEXT NOT NULL,
                    violation_type TEXT NOT NULL,
                    confidence_score REAL NOT NULL,
                    cheating_score REAL NOT NULL,
                    message TEXT NOT NULL,
                    timestamp TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def save(self, violation: ViolationEvent) -> None:
        with self._lock:
            with self._connect() as conn:
                conn.execute(
                    """
                    INSERT INTO violations (
                        session_id, student_id, exam_id, violation_type,
                        confidence_score, cheating_score, message, timestamp
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        violation.session_id,
                        violation.student_id,
                        violation.exam_id,
                        violation.violation_type,
                        violation.confidence_score,
                        violation.cheating_score,
                        violation.message,
                        violation.timestamp.isoformat(),
                    ),
                )
                conn.commit()

    def list_violations(
        self,
        exam_id: str | None = None,
        student_id: str | None = None,
        limit: int = 200,
    ) -> list[dict[str, str | float | int]]:
        query = "SELECT * FROM violations"
        params: list[str | int] = []
        filters: list[str] = []
        if exam_id:
            filters.append("exam_id = ?")
            params.append(exam_id)
        if student_id:
            filters.append("student_id = ?")
            params.append(student_id)
        if filters:
            query += " WHERE " + " AND ".join(filters)
        query += " ORDER BY id DESC LIMIT ?"
        params.append(limit)

        with self._connect() as conn:
            cursor = conn.execute(query, tuple(params))
            rows = cursor.fetchall()

        return [
            {
                "id": row[0],
                "session_id": row[1],
                "student_id": row[2],
                "exam_id": row[3],
                "violation_type": row[4],
                "confidence_score": row[5],
                "cheating_score": row[6],
                "message": row[7],
                "timestamp": row[8],
            }
            for row in rows
        ]
