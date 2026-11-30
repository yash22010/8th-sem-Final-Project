from __future__ import annotations

from dataclasses import dataclass

import cv2
import mediapipe as mp
import numpy as np

from app.config import settings


@dataclass
class FaceEyePoseResult:
    face_count: int
    gaze_away: bool
    gaze_confidence: float
    suspicious_head_pose: bool
    head_pose_confidence: float
    yaw_deg: float
    pitch_deg: float


class FaceEyePoseDetector:
    def __init__(self) -> None:
        self._face_detection = mp.solutions.face_detection.FaceDetection(
            model_selection=0,
            min_detection_confidence=settings.face_detection_min_confidence,
        )
        self._face_mesh = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=settings.face_detection_min_confidence,
            min_tracking_confidence=settings.face_tracking_min_confidence,
        )

    def analyze(self, frame_bgr: np.ndarray) -> FaceEyePoseResult:
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        face_detection_result = self._face_detection.process(rgb)
        detected_faces = len(face_detection_result.detections) if face_detection_result.detections else 0

        gaze_away = False
        gaze_confidence = 0.0
        suspicious_head_pose = False
        head_pose_confidence = 0.0
        yaw_deg = 0.0
        pitch_deg = 0.0

        mesh_result = self._face_mesh.process(rgb)
        mesh_faces = len(mesh_result.multi_face_landmarks) if mesh_result.multi_face_landmarks else 0
        face_count = max(detected_faces, mesh_faces)

        if face_count > 0 and mesh_result.multi_face_landmarks:
            face_landmarks = mesh_result.multi_face_landmarks[0].landmark
            if len(mesh_result.multi_face_landmarks) > 1:
                face_count = max(face_count, 2)

            if face_landmarks:
                gaze_away, gaze_confidence = self._estimate_gaze(face_landmarks, frame_bgr.shape)
                suspicious_head_pose, head_pose_confidence, yaw_deg, pitch_deg = self._estimate_head_pose(
                    face_landmarks, frame_bgr.shape
                )

        return FaceEyePoseResult(
            face_count=face_count,
            gaze_away=gaze_away,
            gaze_confidence=gaze_confidence,
            suspicious_head_pose=suspicious_head_pose,
            head_pose_confidence=head_pose_confidence,
            yaw_deg=yaw_deg,
            pitch_deg=pitch_deg,
        )

    def _estimate_gaze(self, landmarks: list, frame_shape: tuple[int, int, int]) -> tuple[bool, float]:
        h, w = frame_shape[:2]

        # Right eye landmarks
        right_inner = landmarks[133]
        right_outer = landmarks[33]
        right_iris = landmarks[468]

        eye_width = abs((right_outer.x - right_inner.x) * w)
        if eye_width < 1.0:
            return False, 0.0

        iris_pos_ratio = abs((right_iris.x - right_inner.x) / (right_outer.x - right_inner.x + 1e-6))

        away = iris_pos_ratio < 0.28 or iris_pos_ratio > 0.72
        confidence = min(1.0, max(0.0, abs(iris_pos_ratio - 0.5) * 2.0))
        return away, confidence

    def _estimate_head_pose(self, landmarks: list, frame_shape: tuple[int, int, int]) -> tuple[bool, float, float, float]:
        h, w = frame_shape[:2]
        image_points = np.array(
            [
                (landmarks[1].x * w, landmarks[1].y * h),     # Nose tip
                (landmarks[152].x * w, landmarks[152].y * h), # Chin
                (landmarks[33].x * w, landmarks[33].y * h),   # Left eye outer corner
                (landmarks[263].x * w, landmarks[263].y * h), # Right eye outer corner
                (landmarks[61].x * w, landmarks[61].y * h),   # Left mouth
                (landmarks[291].x * w, landmarks[291].y * h), # Right mouth
            ],
            dtype=np.float64,
        )

        model_points = np.array(
            [
                (0.0, 0.0, 0.0),
                (0.0, -63.6, -12.5),
                (-43.3, 32.7, -26.0),
                (43.3, 32.7, -26.0),
                (-28.9, -28.9, -24.1),
                (28.9, -28.9, -24.1),
            ],
            dtype=np.float64,
        )

        focal_length = w
        center = (w / 2, h / 2)
        camera_matrix = np.array(
            [[focal_length, 0, center[0]], [0, focal_length, center[1]], [0, 0, 1]],
            dtype=np.float64,
        )
        dist_coeffs = np.zeros((4, 1))

        success, rotation_vector, _translation_vector = cv2.solvePnP(
            model_points,
            image_points,
            camera_matrix,
            dist_coeffs,
            flags=cv2.SOLVEPNP_ITERATIVE,
        )

        if not success:
            return False, 0.0, 0.0, 0.0

        rotation_matrix, _ = cv2.Rodrigues(rotation_vector)
        sy = np.sqrt(rotation_matrix[0, 0] ** 2 + rotation_matrix[1, 0] ** 2)
        pitch = np.degrees(np.arctan2(rotation_matrix[2, 1], rotation_matrix[2, 2]))
        yaw = np.degrees(np.arctan2(-rotation_matrix[2, 0], sy))

        # solvePnP can return equivalent rotations near +/-180 degrees for a
        # normal forward-facing person. Fold those angles back into the
        # expected human head-pose range so forward faces are not treated as
        # extreme pitch/yaw.
        pitch = self._normalize_pose_angle(float(pitch))
        yaw = self._normalize_pose_angle(float(yaw))

        suspicious = abs(yaw) > settings.head_pose_yaw_threshold_deg or abs(pitch) > settings.head_pose_pitch_threshold_deg
        confidence = min(
            1.0,
            max(
                abs(yaw) / max(settings.head_pose_yaw_threshold_deg, 1.0),
                abs(pitch) / max(settings.head_pose_pitch_threshold_deg, 1.0),
            ),
        )

        return suspicious, confidence, yaw, pitch

    def _normalize_pose_angle(self, angle_deg: float) -> float:
        normalized = ((angle_deg + 180.0) % 360.0) - 180.0

        if normalized > 90.0:
            normalized = 180.0 - normalized
        elif normalized < -90.0:
            normalized = -180.0 - normalized

        return normalized
