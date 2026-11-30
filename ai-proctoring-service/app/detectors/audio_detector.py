from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from app.config import settings


@dataclass
class AudioResult:
    abnormal_noise: bool
    confidence: float
    rms: float
    zcr: float


class AudioDetector:
    def analyze(self, samples: list[float] | np.ndarray, sample_rate: int = 16000) -> AudioResult:
        if len(samples) == 0:
            return AudioResult(abnormal_noise=False, confidence=0.0, rms=0.0, zcr=0.0)

        wav = np.asarray(samples, dtype=np.float32)
        wav = np.clip(wav, -1.0, 1.0)

        rms = float(np.sqrt(np.mean(np.square(wav))))
        zcr = float(np.mean(np.abs(np.diff(np.sign(wav)))) / 2.0)

        abnormal_noise = rms > settings.audio_rms_threshold
        confidence = min(1.0, max(0.0, (rms - settings.audio_rms_threshold) / max(settings.audio_rms_threshold, 1e-6)))

        return AudioResult(
            abnormal_noise=abnormal_noise,
            confidence=confidence,
            rms=rms,
            zcr=zcr,
        )
