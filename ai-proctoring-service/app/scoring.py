from __future__ import annotations

from dataclasses import dataclass, field

from app.config import settings


WEIGHTS = {
    "no_face": 20,
    "multiple_faces": 40,
    "phone_detected": 50,
    "unauthorized_object": 25,
    "looking_away": 10,
    "suspicious_head_pose": 10,
    "noise": 10,
    "tab_switch": 10,
    "screen_sharing": 25,
    "screen_recording": 30,
    "camera_disabled": 30,
    "microphone_disabled": 20,
}


@dataclass
class SessionScore:
    threshold: int = settings.cheating_threshold
    score: float = 0.0
    history: list[dict[str, float | str]] = field(default_factory=list)

    def add(self, violation_type: str, confidence: float) -> float:
        weight = WEIGHTS.get(violation_type, 0)
        increment = weight * max(0.0, min(1.0, confidence))
        self.score = min(100.0, self.score + increment)
        self.history.append(
            {
                "violation_type": violation_type,
                "confidence": round(confidence, 4),
                "increment": round(increment, 4),
                "score": round(self.score, 4),
            }
        )
        return self.score

    @property
    def flagged(self) -> bool:
        return self.score >= float(self.threshold)
