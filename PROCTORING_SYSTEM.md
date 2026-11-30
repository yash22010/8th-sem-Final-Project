# AI-Based Proctoring System Documentation

## Overview

The exam portal includes an advanced, browser-based AI proctoring system that monitors student behavior during exams to prevent cheating. The system detects multiple suspicious behaviors using computer vision, audio analysis, and browser APIs without requiring additional software installation.

## Detected Cheating Behaviors

### 1. **Face Detection & Verification**
- **What it detects**: Ensures the student is present and visible on camera
- **How it works**: Analyzes video frames for face presence using brightness pattern analysis
- **Alert threshold**: Continuous face detection required; 5 consecutive frames without a face triggers a warning
- **Severity**: Critical

### 2. **Multiple Faces Detection**
- **What it detects**: Alert when more than one person is detected in the frame
- **How it works**: Uses pixel brightness clustering to identify separate faces
- **Alert threshold**: More than 1 face detected in frame
- **Severity**: Critical (indicates unauthorized assistance)
- **Event type**: `multiple_faces`

### 3. **Eye Gaze Tracking**
- **What it detects**: Student looking away from screen (suspected cheating from external materials)
- **How it works**: Analyzes darkness patterns around eye regions; low eye openness indicates looking away
- **Alert threshold**: 3+ consecutive frames of low eye openness (1.5 seconds)
- **Severity**: Warning
- **Event type**: `gaze_away`

### 4. **Phone/Device Detection**
- **What it detects**: Unauthorized devices (phones, tablets) visible in background
- **How it works**: Scans video frame for distinct bright areas characteristic of device screens
- **Alert threshold**: Bright regions detected in peripheral areas
- **Severity**: Warning
- **Event type**: `device_detected`

### 5. **Screen Sharing Detection**
- **What it detects**: Active screen sharing or secondary display mirroring
- **How it works**: Analyzes unusual screen aspect ratios and external display indicators
- **Alert threshold**: Non-standard aspect ratio detected (< 1.3 or > 2.0)
- **Severity**: Critical
- **Event type**: `screen_sharing`

### 6. **Screen Recording Detection**
- **What it detects**: Attempts to record screen or use getDisplayMedia API
- **How it works**: Intercepts `navigator.mediaDevices.getDisplayMedia()` calls
- **Alert threshold**: Any screen recording attempt
- **Severity**: Critical
- **Event type**: `screen_recording`

### 7. **Noise Detection**
- **What it detects**: Excessive background noise (suspicious conversations or assistance)
- **How it works**: Analyzes microphone audio frequency data via Web Audio API
- **Alert threshold**: Average frequency magnitude > 100 for 5+ consecutive frames (1.5 seconds)
- **Severity**: Warning
- **Event type**: `high_noise`

### 8. **Tab Switching Detection**
- **What it detects**: Student switching to other browser tabs during exam
- **How it works**: Monitors `visibilitychange` event when tab loses focus
- **Alert threshold**: Immediate on tab hidden
- **Severity**: Critical
- **Event type**: `tab_hidden`

### 9. **Fullscreen Exit Detection**
- **What it detects**: Student exiting fullscreen mode
- **How it works**: Monitors `fullscreenchange` event
- **Alert threshold**: Immediate on fullscreen exit
- **Severity**: Critical
- **Event type**: `fullscreen_exit`

### 10. **Camera/Microphone Monitoring**
- **What it detects**: Camera or microphone disabled/disconnected during exam
- **How it works**: Tracks `onended` and `onmute` events on MediaStreamTrack
- **Alert threshold**: Immediate on device status change
- **Severity**: Critical (camera) / Info (microphone)
- **Event types**: `camera_disabled`, `mic_disabled`

### 11. **Copy/Paste Prevention**
- **What it detects**: Copy/paste attempts (copying answers or pasting from external sources)
- **How it works**: Intercepts `copy` and `paste` events
- **Alert threshold**: Immediate prevention
- **Severity**: Warning
- **Event type**: `copy_attempt`

## System Architecture

### Core Components

#### `ProctoringMonitor` Class
Located in `/lib/proctoring.ts`, this is the main class that orchestrates all proctoring detection.

**Key methods:**
- `startMonitoring(videoElement)` - Initializes all detection systems
- `stopMonitoring()` - Stops all detection and cleans up resources
- `getEvents()` - Returns array of all proctoring events
- `getStatus()` - Returns current monitoring status and statistics
- `isMaxWarningsReached()` - Checks if exam should be terminated

**Detection subsystems:**
1. `startFaceDetection()` - Runs at 500ms intervals
2. `startGazeTracking()` - Runs at 500ms intervals
3. `startNoiseDetection()` - Runs at 300ms intervals
4. `startDeviceDetection()` - Runs at 2000ms intervals
5. `startScreenShareDetection()` - Runs at 3000ms intervals
6. Traditional monitors for visibility, fullscreen, copy/paste

### Event System

Each detection event is recorded with:
```typescript
interface ProctoringEvent {
  type: string // Detection type (e.g., 'face_lost', 'multiple_faces')
  timestamp: number // Event time in milliseconds
  severity: 'info' | 'warning' | 'critical' // Severity level
  message: string // Human-readable description
  metadata?: object // Additional event data (confidence, values, etc.)
}
```

## Warning System

- **Maximum warnings**: 3 per exam
- **Warning triggers**: Critical severity events and repeat violations
- **Auto-submit**: Exam automatically submits when max warnings reached
- **Recorded**: All incidents logged for exam review

## Student Alerts

During exam:
- Real-time notification of proctoring issues
- Live proctoring events sidebar showing last 5 events
- Warning counter (X/3)
- Color-coded severity (red=critical, yellow=warning, blue=info)

After exam:
- Detailed incident log on results page
- Event type statistics
- Timeline of all incidents
- Impact assessment on exam validity

## Implementation Details

### Face Detection Algorithm
Uses brightness-based heuristics:
1. Capture video frame to canvas
2. Calculate average pixel brightness
3. Count dark and bright pixels
4. Detect face if: brightness between 50-200 AND dark pixels > 10% of image
5. Multiple faces detected if bright pixels exceed threshold

### Gaze Tracking Algorithm
Analyzes eye region:
1. Sample brightness in upper-center region (eye area)
2. Calculate percentage of dark pixels
3. If > 70% dark, eyes likely closed or looking away
4. Trigger warning after 3 consecutive frames (1.5 seconds)

### Noise Detection Algorithm
Uses Web Audio API:
1. Create AudioContext from microphone stream
2. Create AnalyserNode for frequency analysis
3. Get frequency data array via `getByteFrequencyData()`
4. Calculate average magnitude across frequencies
5. Threshold: average > 100 indicates loud noise

### Device Detection Algorithm
Analyzes frame brightness:
1. Scan entire frame for pixel brightness
2. Count pixels with brightness > 220 (screen-like)
3. If significant bright regions, device detected
4. Throttled to 2 second intervals to avoid false positives

## Performance Considerations

- All detection runs in browser (no server calls)
- Detection intervals optimized to balance accuracy vs. performance
- Canvas operations cached where possible
- Audio analysis limited to 2048 FFT size
- Event throttling prevents alert spam

## Browser Requirements

- Modern browser with support for:
  - `getUserMedia()` API (webcam/mic access)
  - Web Audio API (noise detection)
  - Canvas API (image analysis)
  - `visibilitychange` event
  - `fullscreenchange` event
  - MediaStreamTrack events

Supported browsers:
- Chrome/Edge 21+
- Firefox 25+
- Safari 14.1+
- Opera 18+

## Privacy & Data Handling

- All processing happens in-browser
- No video/audio sent to server (only events)
- Webcam access requires explicit user permission
- Students can review all events in results page
- Events stored with submission for audit trail

## Configuration

### Adjusting Thresholds

Edit `/lib/proctoring.ts`:

```typescript
// Face detection threshold (consecutive frames without face)
const faceDetectionThreshold = 5 // ~2.5 seconds

// Gaze away detection (consecutive frames looking away)
if (gazeLookawayCounts >= 3) // ~1.5 seconds

// Noise detection threshold (frequency magnitude)
const isHighNoise = average > 100 // Adjust value

// Device detection brightness threshold
if (brightness > 220) // Adjust value
```

### Max Warnings

Default: 3 warnings, then auto-submit.

To change:
```typescript
private maxWarnings = 3 // Modify this value
```

## Testing Recommendations

1. **Face Detection**: Test with and without face present
2. **Multiple Faces**: Test with two people in frame
3. **Gaze Away**: Test by looking to the side
4. **Noise**: Play music/conversation during exam
5. **Device**: Show phone/tablet in background
6. **Tab Switch**: Switch to another tab
7. **Fullscreen Exit**: Press Escape to exit fullscreen
8. **Copy/Paste**: Attempt to copy/paste text

## Future Enhancements

1. **ML-based face detection** (using MediaPipe or face-api.js)
2. **Real-time head pose estimation** (detecting if student faces monitor)
3. **Liveness detection** (ensuring it's a real person, not a photo)
4. **Hand movement tracking** (detecting if student is writing answers on paper)
5. **Server-side event analysis** (ML model to flag suspicious patterns)
6. **Integration with identity verification** (proctoring with photo ID verification)
7. **Keystroke dynamics analysis** (detect if different person took exam)

## Troubleshooting

### "Webcam access denied"
- Check browser permissions for camera/microphone
- User may need to approve camera access
- Some browsers require HTTPS for camera access

### "High false positive rate"
- Adjust brightness thresholds in `analyzeFaceFrame()`
- Increase detection interval to reduce sensitivity
- Improve lighting conditions during test

### "Noise detection too sensitive"
- Increase frequency magnitude threshold (line ~300)
- Reduce consecutive frame requirement
- Test in actual exam environment

## Support & Feedback

For issues or enhancement requests, document:
- Browser and version
- Detection type with false positive/negative
- Steps to reproduce
- Environmental conditions (lighting, noise, etc.)
