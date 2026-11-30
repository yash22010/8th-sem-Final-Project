# AI Proctoring Microservice (Real-Time)

This service provides real-time AI-based proctoring for online exams and can be integrated with your existing exam backend.

## Features

- Face detection (face missing alert)
- Multiple face detection
- Eye gaze tracking (frequent look-away)
- Head pose estimation (suspicious yaw/pitch)
- Object detection with YOLOv8 (phone and unauthorized objects)
- Audio/noise anomaly detection
- Frontend signal ingestion for:
  - Tab switch
  - Screen sharing
  - Screen recording (heuristic)
  - Camera/microphone disabled
- Weighted cheating score (0-100)
- Real-time alerts through WebSocket
- Violation logging to SQLite
- Optional forwarding of violations to your backend REST API

## Stack

- FastAPI
- OpenCV
- MediaPipe
- YOLOv8 (Ultralytics)
- NumPy

## Project Structure

```
ai-proctoring-service/
  app/
    detectors/
      audio_detector.py
      face_eye_pose.py
      object_detector.py
    backend_client.py
    config.py
    main.py
    pipeline.py
    schemas.py
    scoring.py
    storage.py
  .env.example
  requirements.txt
```

## Setup

1. Create virtual environment and install deps:

```bash
cd ai-proctoring-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

2. Configure environment:

```bash
copy .env.example .env
```

3. Run service:

```bash
python -m app.main
```

Service defaults to `http://localhost:8001`.

## Real-Time Flow

1. Frontend opens WebSocket:

`ws://localhost:8001/ws/proctor/{exam_id}/{student_id}`

2. Frontend sends JSON messages:

- Frame message:

```json
{
  "type": "frame",
  "image": "data:image/jpeg;base64,...",
  "timestamp_ms": 1710000000
}
```

- Audio message:

```json
{
  "type": "audio",
  "samples": [0.01, -0.02, 0.03],
  "sample_rate": 16000,
  "timestamp_ms": 1710000001
}
```

- Frontend event message:

```json
{
  "type": "frontend_event",
  "event": "tab_switch",
  "hidden": true,
  "timestamp_ms": 1710000002
}
```

3. Service responds with live analysis:

```json
{
  "type": "analysis",
  "cheating_score": 35.0,
  "flagged": false,
  "violations": [
    {
      "session_id": "...",
      "student_id": "12",
      "exam_id": "exam-1",
      "violation_type": "tab_switch",
      "confidence_score": 1.0,
      "cheating_score": 10.0,
      "message": "Exam tab switched or hidden",
      "timestamp": "2026-04-09T10:00:00"
    }
  ],
  "violations_count": 2
}
```

## Scoring Policy

- No face: +20
- Multiple faces: +40
- Phone detected: +50
- Looking away: +10
- Noise: +10
- Tab switch: +10

Additional:

- Head pose suspicious: +10
- Screen sharing: +25
- Screen recording: +30
- Camera disabled: +30
- Microphone disabled: +20

Final score is clamped to `100` and flagged when score >= `CHEATING_THRESHOLD`.

## REST Endpoints

- `GET /health`
- `GET /sessions/{exam_id}/{student_id}`
- `GET /violations?exam_id=&student_id=&limit=`
- `WS /ws/proctor/{exam_id}/{student_id}`

## Integration with Backend

The microservice forwards each violation to:

`BACKEND_ALERT_URL` (default: `http://localhost:3000/api/proctoring/violations`)

Payload includes:

- examId
- studentId
- type
- timestamp
- message
- confidenceScore
- cheatingScore
- sessionId

## Performance Notes

- Object detection runs every N frames (`OBJECT_DETECT_EVERY_N_FRAMES`) to keep latency low.
- YOLO default model is `yolov8n.pt` for speed.
- For production, run with GPU-enabled PyTorch and reduce frame send rate from frontend (for example 5-10 FPS).
