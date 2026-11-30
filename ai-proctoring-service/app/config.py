from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    host: str = "0.0.0.0"
    port: int = 8001
    debug: bool = False

    backend_alert_url: str = "http://localhost:3000/api/proctoring/violations"
    backend_api_timeout_seconds: float = 2.0

    yolo_model: str = "yolov8n.pt"
    yolo_confidence: float = 0.35
    object_detect_every_n_frames: int = 1

    face_detection_min_confidence: float = 0.35
    face_tracking_min_confidence: float = 0.35
    face_missing_grace_seconds: float = 0.5
    multiple_faces_frame_streak: int = 1
    gaze_away_frame_streak: int = 2
    head_pose_frame_streak: int = 2
    head_pose_yaw_threshold_deg: float = 25.0
    head_pose_pitch_threshold_deg: float = 20.0

    audio_rms_threshold: float = 0.08

    cheating_threshold: int = 70
    sqlite_db_path: str = "./violations.db"


settings = Settings()
