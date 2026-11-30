from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field


ViolationType = Literal[
    "no_face",
    "multiple_faces",
    "looking_away",
    "suspicious_head_pose",
    "phone_detected",
    "unauthorized_object",
    "noise",
    "tab_switch",
    "screen_sharing",
    "screen_recording",
    "camera_disabled",
    "microphone_disabled",
]


class ViolationEvent(BaseModel):
    session_id: str
    student_id: str
    exam_id: str
    violation_type: ViolationType
    confidence_score: float = Field(ge=0.0, le=1.0)
    cheating_score: float = Field(ge=0.0, le=100.0)
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FrameMessage(BaseModel):
    type: Literal["frame"]
    image: str
    timestamp_ms: int | None = None


class AudioMessage(BaseModel):
    type: Literal["audio"]
    samples: list[float]
    sample_rate: int = 16000
    timestamp_ms: int | None = None


class FrontendEventMessage(BaseModel):
    type: Literal["frontend_event"]
    event: Literal["tab_switch", "screen_sharing", "screen_recording", "device_status"]
    hidden: bool | None = None
    active: bool | None = None
    camera_on: bool | None = None
    mic_on: bool | None = None
    timestamp_ms: int | None = None


class SessionStateResponse(BaseModel):
    session_id: str
    student_id: str
    exam_id: str
    cheating_score: float
    flagged: bool
    violations_count: int
