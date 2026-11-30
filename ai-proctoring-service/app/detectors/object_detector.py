from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from ultralytics import YOLO

from app.config import settings


TARGET_OBJECTS = {
    "cell phone": "phone_detected",
    "book": "unauthorized_object",
    "laptop": "unauthorized_object",
    "tablet": "unauthorized_object",
}


@dataclass
class ObjectDetection:
    label: str
    confidence: float
    mapped_violation: str


class ObjectDetector:
    def __init__(self) -> None:
        self._model = YOLO(settings.yolo_model)

    def analyze(self, frame_bgr: np.ndarray) -> list[ObjectDetection]:
        detections: list[ObjectDetection] = []
        results = self._model.predict(
            source=frame_bgr,
            conf=settings.yolo_confidence,
            verbose=False,
            classes=None,
            device="cpu",
        )

        for result in results:
            if result.boxes is None:
                continue
            for box in result.boxes:
                cls_id = int(box.cls[0].item())
                conf = float(box.conf[0].item())
                label = self._model.names.get(cls_id, str(cls_id))
                if label in TARGET_OBJECTS:
                    detections.append(
                        ObjectDetection(
                            label=label,
                            confidence=conf,
                            mapped_violation=TARGET_OBJECTS[label],
                        )
                    )
        return detections
