from __future__ import annotations

import httpx

from app.config import settings
from app.schemas import ViolationEvent


class BackendAlertClient:
    def __init__(self) -> None:
        self._client = httpx.AsyncClient(timeout=settings.backend_api_timeout_seconds)

    async def send_violation(self, event: ViolationEvent) -> None:
        payload = {
            "examId": event.exam_id,
            "studentId": int(event.student_id) if event.student_id.isdigit() else event.student_id,
            "type": event.violation_type,
            "timestamp": event.timestamp.isoformat(),
            "message": event.message,
            "confidenceScore": event.confidence_score,
            "cheatingScore": event.cheating_score,
            "sessionId": event.session_id,
        }
        try:
            await self._client.post(settings.backend_alert_url, json=payload)
        except Exception:
            # Network failures are tolerated so real-time detection continues.
            return

    async def close(self) -> None:
        await self._client.aclose()
