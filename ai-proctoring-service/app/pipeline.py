from __future__ import annotations

import base64
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone

import cv2
import numpy as np

from app.config import settings
from app.detectors.audio_detector import AudioDetector
from app.detectors.face_eye_pose import FaceEyePoseDetector
from app.detectors.object_detector import ObjectDetector
from app.schemas import ViolationEvent
from app.scoring import SessionScore


def decode_frame_b64(image_payload: str) -> np.ndarray:
    b64 = image_payload.split(",", 1)[-1]
    raw = base64.b64decode(b64)
    arr = np.frombuffer(raw, dtype=np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Unable to decode frame")
    return frame


@dataclass
class SessionContext:
    session_id: str
    student_id: str
    exam_id: str
    score: SessionScore = field(default_factory=SessionScore)
    violations_count: int = 0
    frames_seen: int = 0
    no_face_since: float | None = None
    gaze_away_streak: int = 0
    head_pose_streak: int = 0
    multiple_faces_streak: int = 0


class ProctoringPipeline:
    def __init__(self) -> None:
        self.face_detector = FaceEyePoseDetector()
        self.object_detector = ObjectDetector()
        self.audio_detector = AudioDetector()

    def process_frame(self, ctx: SessionContext, image_payload: str) -> list[ViolationEvent]:
        frame = decode_frame_b64(image_payload)
        ctx.frames_seen += 1
        now = time.time()

        result = self.face_detector.analyze(frame)
        violations: list[ViolationEvent] = []

        if result.face_count == 0:
            if ctx.no_face_since is None:
                ctx.no_face_since = now
            missing_for = now - ctx.no_face_since
            if missing_for >= settings.face_missing_grace_seconds:
                violations.append(self._make_violation(ctx, "no_face", 1.0, "Student face is not visible"))
        else:
            ctx.no_face_since = None

        if result.face_count > 1:
            ctx.multiple_faces_streak += 1
        else:
            ctx.multiple_faces_streak = 0

        if ctx.multiple_faces_streak >= settings.multiple_faces_frame_streak:
            conf = min(1.0, result.face_count / 3.0)
            violations.append(
                self._make_violation(ctx, "multiple_faces", conf, f"Detected {result.face_count} faces in frame")
            )
            ctx.multiple_faces_streak = 0

        if result.gaze_away:
            ctx.gaze_away_streak += 1
        else:
            ctx.gaze_away_streak = 0
        if ctx.gaze_away_streak >= settings.gaze_away_frame_streak:
            violations.append(
                self._make_violation(
                    ctx,
                    "looking_away",
                    max(result.gaze_confidence, 0.5),
                    "Frequent gaze away from screen detected",
                )
            )
            ctx.gaze_away_streak = 0

        if result.suspicious_head_pose:
            ctx.head_pose_streak += 1
        else:
            ctx.head_pose_streak = 0

        if ctx.head_pose_streak >= settings.head_pose_frame_streak:
            msg = f"Suspicious head pose (yaw={result.yaw_deg:.1f}, pitch={result.pitch_deg:.1f})"
            violations.append(
                self._make_violation(ctx, "suspicious_head_pose", max(result.head_pose_confidence, 0.5), msg)
            )
            ctx.head_pose_streak = 0

        if ctx.frames_seen % max(settings.object_detect_every_n_frames, 1) == 0:
            objects = self.object_detector.analyze(frame)
            for obj in objects:
                message = f"Detected {obj.label} in exam frame"
                violations.append(self._make_violation(ctx, obj.mapped_violation, obj.confidence, message))

        return violations

    def process_audio(self, ctx: SessionContext, samples: list[float], sample_rate: int) -> list[ViolationEvent]:
        result = self.audio_detector.analyze(samples, sample_rate)
        if not result.abnormal_noise:
            return []
        return [
            self._make_violation(
                ctx,
                "noise",
                max(result.confidence, 0.4),
                f"Abnormal background noise detected (rms={result.rms:.3f}, zcr={result.zcr:.3f})",
            )
        ]

    def process_frontend_event(self, ctx: SessionContext, event: dict) -> list[ViolationEvent]:
        event_name = event.get("event")
        violations: list[ViolationEvent] = []

        if event_name == "tab_switch" and bool(event.get("hidden", False)):
            violations.append(self._make_violation(ctx, "tab_switch", 1.0, "Exam tab switched or hidden"))
        elif event_name == "screen_sharing" and bool(event.get("active", False)):
            violations.append(self._make_violation(ctx, "screen_sharing", 1.0, "Screen sharing was detected"))
        elif event_name == "screen_recording" and bool(event.get("active", False)):
            violations.append(self._make_violation(ctx, "screen_recording", 0.9, "Screen recording heuristic triggered"))
        elif event_name == "device_status":
            if event.get("camera_on") is False:
                violations.append(self._make_violation(ctx, "camera_disabled", 1.0, "Camera was disabled"))
            if event.get("mic_on") is False:
                violations.append(self._make_violation(ctx, "microphone_disabled", 1.0, "Microphone was disabled"))

        return violations

    def _make_violation(
        self,
        ctx: SessionContext,
        violation_type: str,
        confidence: float,
        message: str,
    ) -> ViolationEvent:
        score = ctx.score.add(violation_type, confidence)
        ctx.violations_count += 1
        return ViolationEvent(
            session_id=ctx.session_id,
            student_id=ctx.student_id,
            exam_id=ctx.exam_id,
            violation_type=violation_type,
            confidence_score=round(float(confidence), 4),
            cheating_score=round(float(score), 2),
            message=message,
            timestamp=datetime.now(timezone.utc),
        )
