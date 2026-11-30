from __future__ import annotations

import uuid
from dataclasses import asdict

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.backend_client import BackendAlertClient
from app.config import settings
from app.pipeline import ProctoringPipeline, SessionContext
from app.schemas import AudioMessage, FrameMessage, FrontendEventMessage, SessionStateResponse
from app.storage import ViolationStore


app = FastAPI(title="AI Proctoring Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pipeline = ProctoringPipeline()
store = ViolationStore()
backend_client = BackendAlertClient()
sessions: dict[str, SessionContext] = {}


def _session_key(exam_id: str, student_id: str) -> str:
    return f"{exam_id}:{student_id}"


def _get_or_create_session(exam_id: str, student_id: str) -> SessionContext:
    key = _session_key(exam_id, student_id)
    if key not in sessions:
        sessions[key] = SessionContext(
            session_id=str(uuid.uuid4()),
            student_id=student_id,
            exam_id=exam_id,
        )
    return sessions[key]


@app.get("/health")
async def health() -> dict:
    return {
        "ok": True,
        "service": "ai-proctoring-service",
        "active_sessions": len(sessions),
        "config": {
            "cheating_threshold": settings.cheating_threshold,
            "object_model": settings.yolo_model,
        },
    }


@app.get("/sessions/{exam_id}/{student_id}")
async def get_session_state(exam_id: str, student_id: str) -> SessionStateResponse:
    ctx = _get_or_create_session(exam_id, student_id)
    return SessionStateResponse(
        session_id=ctx.session_id,
        student_id=ctx.student_id,
        exam_id=ctx.exam_id,
        cheating_score=ctx.score.score,
        flagged=ctx.score.flagged,
        violations_count=ctx.violations_count,
    )


@app.get("/violations")
async def list_violations(
    exam_id: str | None = None,
    student_id: str | None = None,
    limit: int = 200,
) -> dict:
    return {"violations": store.list_violations(exam_id=exam_id, student_id=student_id, limit=limit)}


@app.websocket("/ws/proctor/{exam_id}/{student_id}")
async def ws_proctor(websocket: WebSocket, exam_id: str, student_id: str) -> None:
    await websocket.accept()
    ctx = _get_or_create_session(exam_id, student_id)

    await websocket.send_json(
        {
            "type": "session_started",
            "session": {
                "session_id": ctx.session_id,
                "student_id": ctx.student_id,
                "exam_id": ctx.exam_id,
            },
        }
    )

    try:
        while True:
            message = await websocket.receive_json()
            msg_type = message.get("type")

            violations = []
            if msg_type == "frame":
                parsed = FrameMessage(**message)
                violations = pipeline.process_frame(ctx, parsed.image)
            elif msg_type == "audio":
                parsed = AudioMessage(**message)
                violations = pipeline.process_audio(ctx, parsed.samples, parsed.sample_rate)
            elif msg_type == "frontend_event":
                parsed = FrontendEventMessage(**message)
                violations = pipeline.process_frontend_event(ctx, parsed.model_dump())
            elif msg_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            for violation in violations:
                store.save(violation)
                await backend_client.send_violation(violation)

            await websocket.send_json(
                {
                    "type": "analysis",
                    "cheating_score": round(ctx.score.score, 2),
                    "flagged": ctx.score.flagged,
                    "violations": [v.model_dump(mode="json") for v in violations],
                    "violations_count": ctx.violations_count,
                }
            )
    except WebSocketDisconnect:
        return
    except Exception as exc:
        await websocket.send_json({"type": "error", "message": str(exc)})


@app.on_event("shutdown")
async def shutdown_event() -> None:
    await backend_client.close()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=settings.debug)
