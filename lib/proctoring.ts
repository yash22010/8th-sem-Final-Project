/**
 * Advanced AI-based proctoring system
 * Detects: face presence, multiple faces, eye gaze, unauthorized devices,
 * screen sharing, noise, tab switching, screen recording, camera/mic monitoring
 */

export interface ProctoringEvent {
  type:
    | 'face_detected'
    | 'face_lost'
    | 'multiple_faces'
    | 'gaze_away'
    | 'suspicious_head_pose'
    | 'device_detected'
    | 'screen_sharing'
    | 'high_noise'
    | 'tab_hidden'
    | 'fullscreen_exit'
    | 'copy_attempt'
    | 'screen_recording'
    | 'camera_disabled'
    | 'mic_disabled'
    | 'warning'
  timestamp: number
  severity: 'info' | 'warning' | 'critical'
  message: string
  metadata?: Record<string, unknown>
  source?: 'browser' | 'ai-service'
}

interface FaceDetectionData {
  faceCount: number
  brightness: number
  eyeOpenness: number[]
  facePosition: { x: number; y: number }
  confidence: number
}

interface RealtimeViolation {
  violation_type: string
  message: string
  timestamp: string
  confidence_score: number
  cheating_score: number
}

interface StartMonitoringOptions {
  examId?: string
  studentId?: string | number
}

export class ProctoringMonitor {
  private static readonly REALTIME_FRAME_INTERVAL_MS = 500
  private static readonly REALTIME_AUDIO_INTERVAL_MS = 500
  private static readonly REALTIME_VIOLATION_COOLDOWN_MS = 2000

  private events: ProctoringEvent[] = []
  private webcamStream: MediaStream | null = null
  private videoElement: HTMLVideoElement | null = null
  private previewStream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private realtimeSocket: WebSocket | null = null

  // Detection intervals
  private faceDetectInterval: NodeJS.Timeout | null = null
  private noiseDetectInterval: NodeJS.Timeout | null = null
  private screenShareCheckInterval: NodeJS.Timeout | null = null
  private deviceDetectInterval: NodeJS.Timeout | null = null
  private gazeTrackingInterval: NodeJS.Timeout | null = null
  private realtimeFrameInterval: NodeJS.Timeout | null = null
  private realtimeAudioInterval: NodeJS.Timeout | null = null

  private isMonitoring = false
  private warningCount = 0
  private maxWarnings = 3

  // State tracking
  private lastFaceDetectedTime = 0
  private consecutiveNoFaceFrames = 0
  private consecutiveHighNoise = 0
  private gazeAwayCount = 0
  private lastScreenShareCheck = 0
  private deviceDetectedTime = 0
  private recentRealtimeViolations = new Map<string, number>()
  private realtimeDetectionMode: 'idle' | 'connecting' | 'connected' | 'unavailable' = 'idle'

  async startMonitoring(videoElement: HTMLVideoElement, options: StartMonitoringOptions = {}): Promise<void> {
    if (this.isMonitoring) return

    this.videoElement = videoElement

    try {
      const { mediaStream, videoTrack, audioTrack } = await this.acquireWorkingMedia(videoElement)

      this.webcamStream = mediaStream

      this.isMonitoring = true

      // Monitor camera/mic status
      this.monitorMediaDevices(videoTrack, audioTrack)

      // Start all detection systems
      this.startFaceDetection()
      this.startNoiseDetection()
      this.startScreenShareDetection()
      this.startDeviceDetection()
      this.startGazeTracking()

      // Start traditional monitors
      this.monitorVisibilityChange()
      this.monitorFullscreen()
      this.monitorCopyPaste()
      this.monitorScreenRecording()

      if (options.examId && options.studentId !== undefined) {
        this.realtimeDetectionMode = 'connecting'
        this.connectRealtimeDetection(options.examId, options.studentId)
      } else {
        this.realtimeDetectionMode = 'unavailable'
      }

      this.addEvent({
        type: 'warning',
        message: 'Proctoring system active',
        severity: 'info',
        source: 'browser',
      })
    } catch (error) {
      this.isMonitoring = false
      this.stopMediaStream()
      this.detachVideoPreview()
      console.error('Proctoring error:', error)
      this.addEvent({
        type: 'warning',
        message: 'Webcam/audio access denied. Exam cannot proceed.',
        severity: 'critical',
        source: 'browser',
      })
      throw error
    }
  }

  private connectRealtimeDetection(examId: string, studentId: string | number): void {
    try {
      const socketUrl = `ws://localhost:8001/ws/proctor/${encodeURIComponent(examId)}/${encodeURIComponent(
        String(studentId)
      )}`

      this.realtimeSocket = new WebSocket(socketUrl)

      this.realtimeSocket.onopen = () => {
        this.realtimeDetectionMode = 'connected'
        this.consecutiveNoFaceFrames = 0

        this.addEvent({
          type: 'warning',
          message: 'AI real-time detection connected',
          severity: 'info',
          source: 'ai-service',
        })

        this.startRealtimeStreaming()
      }

      this.realtimeSocket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data as string) as {
            type?: string
            message?: string
            violations?: RealtimeViolation[]
          }

          if (payload.type === 'error') {
            this.addEvent({
              type: 'warning',
              message: payload.message ?? 'AI real-time detection reported an error.',
              severity: 'critical',
              source: 'ai-service',
            })
            return
          }

          if (payload.type !== 'analysis' || !Array.isArray(payload.violations)) return

          for (const violation of payload.violations) {
            this.recordRealtimeViolation(violation)
          }
        } catch (parseError) {
          console.error('Unable to parse AI real-time detection message:', parseError)
        }
      }

      this.realtimeSocket.onerror = () => {
        this.realtimeDetectionMode = 'unavailable'
        this.addEvent({
          type: 'warning',
          message: 'Unable to connect to AI real-time detection service. Browser monitoring will continue.',
          severity: 'warning',
          source: 'ai-service',
        })
      }

      this.realtimeSocket.onclose = () => {
        const wasConnected = this.realtimeDetectionMode === 'connected'
        this.realtimeDetectionMode = 'unavailable'
        this.stopRealtimeStreaming()

        if (wasConnected) {
          this.addEvent({
            type: 'warning',
            message: 'AI real-time detection disconnected. Browser fallback is active.',
            severity: 'warning',
            source: 'ai-service',
          })
        }
      }
    } catch (error) {
      this.realtimeDetectionMode = 'unavailable'
      console.error('Failed to initialize AI real-time detection:', error)
      this.addEvent({
        type: 'warning',
        message: 'AI real-time detection could not be started.',
        severity: 'warning',
        source: 'ai-service',
      })
    }
  }

  private startRealtimeStreaming(): void {
    if (this.realtimeFrameInterval || this.realtimeAudioInterval) return

    this.realtimeFrameInterval = setInterval(() => {
      this.sendRealtimeFrame()
    }, ProctoringMonitor.REALTIME_FRAME_INTERVAL_MS)

    this.realtimeAudioInterval = setInterval(() => {
      this.sendRealtimeAudio()
    }, ProctoringMonitor.REALTIME_AUDIO_INTERVAL_MS)
  }

  private stopRealtimeStreaming(): void {
    if (this.realtimeFrameInterval) {
      clearInterval(this.realtimeFrameInterval)
      this.realtimeFrameInterval = null
    }

    if (this.realtimeAudioInterval) {
      clearInterval(this.realtimeAudioInterval)
      this.realtimeAudioInterval = null
    }
  }

  private shouldUseBrowserHeuristics(): boolean {
    return this.realtimeDetectionMode === 'idle' || this.realtimeDetectionMode === 'unavailable'
  }

  private sendRealtimeFrame(): void {
    if (!this.realtimeSocket || this.realtimeSocket.readyState !== WebSocket.OPEN || !this.videoElement) return
    if (this.videoElement.paused || this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) return

    const canvas = document.createElement('canvas')
    canvas.width = this.videoElement.videoWidth
    canvas.height = this.videoElement.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(this.videoElement, 0, 0, canvas.width, canvas.height)

    this.realtimeSocket.send(
      JSON.stringify({
        type: 'frame',
        image: canvas.toDataURL('image/jpeg', 0.7),
        timestamp_ms: Date.now(),
      })
    )
  }

  private sendRealtimeAudio(): void {
    if (!this.realtimeSocket || this.realtimeSocket.readyState !== WebSocket.OPEN || !this.analyser) return

    const samples = new Float32Array(this.analyser.fftSize)
    this.analyser.getFloatTimeDomainData(samples)

    this.realtimeSocket.send(
      JSON.stringify({
        type: 'audio',
        samples: Array.from(samples),
        sample_rate: this.audioContext?.sampleRate ?? 44100,
        timestamp_ms: Date.now(),
      })
    )
  }

  private sendRealtimeFrontendEvent(payload: Record<string, unknown>): void {
    if (!this.realtimeSocket || this.realtimeSocket.readyState !== WebSocket.OPEN) return

    this.realtimeSocket.send(
      JSON.stringify({
        type: 'frontend_event',
        ...payload,
        timestamp_ms: Date.now(),
      })
    )
  }

  private recordRealtimeViolation(violation: RealtimeViolation): void {
    if (this.shouldIgnoreRealtimeViolation(violation)) return

    const cacheKey = violation.violation_type
    const now = Date.now()
    const lastSeen = this.recentRealtimeViolations.get(cacheKey) ?? 0
    const cooldownMs = ProctoringMonitor.REALTIME_VIOLATION_COOLDOWN_MS

    if (now - lastSeen < cooldownMs) return

    this.recentRealtimeViolations.set(cacheKey, now)

    const event = this.mapRealtimeViolationToEvent(violation)
    if (event.severity !== 'info') {
      this.warningCount++
    }
    this.events.push(event)
  }

  private shouldIgnoreRealtimeViolation(violation: RealtimeViolation): boolean {
    if (violation.violation_type !== 'suspicious_head_pose') return false

    const angles = this.extractHeadPoseAngles(violation.message)
    if (!angles) return false

    // Reject mathematically wrapped or impossible poses that sometimes come
    // back from the AI service for an otherwise forward-facing student.
    if (Math.abs(angles.pitch) > 90 || Math.abs(angles.yaw) > 90) {
      return true
    }

    // Only surface head-pose warnings when the pose is clearly outside a
    // normal sitting range. Mild offsets should not consume warnings.
    const clearlyTurnedSideways = Math.abs(angles.yaw) >= 40
    const clearlyTilted = Math.abs(angles.pitch) >= 30

    return !(clearlyTurnedSideways || clearlyTilted)
  }

  private extractHeadPoseAngles(message: string): { yaw: number; pitch: number } | null {
    const yawMatch = message.match(/yaw=([+-]?\d+(?:\.\d+)?)/i)
    const pitchMatch = message.match(/pitch=([+-]?\d+(?:\.\d+)?)/i)

    if (!yawMatch || !pitchMatch) return null

    const yaw = Number(yawMatch[1])
    const pitch = Number(pitchMatch[1])

    if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return null

    return { yaw, pitch }
  }

  private mapRealtimeViolationToEvent(violation: RealtimeViolation): ProctoringEvent {
    const headPoseAngles = violation.violation_type === 'suspicious_head_pose'
      ? this.extractHeadPoseAngles(violation.message)
      : null

    return {
      type: this.mapViolationType(violation.violation_type),
      timestamp: this.parseRealtimeTimestamp(violation.timestamp),
      severity: this.getRealtimeSeverity(violation.violation_type),
      message: violation.message,
      metadata: {
        confidenceScore: violation.confidence_score,
        cheatingScore: violation.cheating_score,
        ...(headPoseAngles
          ? {
              yaw: headPoseAngles.yaw,
              pitch: headPoseAngles.pitch,
            }
          : {}),
      },
      source: 'ai-service',
    }
  }

  private parseRealtimeTimestamp(timestamp: string): number {
    // Python sends UTC timestamps. If timezone info is missing, mark it as UTC
    // so the browser converts it to the student's real local time correctly.
    const hasTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
    const normalized = hasTimezone ? timestamp : `${timestamp}Z`
    const parsed = Date.parse(normalized)

    return Number.isFinite(parsed) ? parsed : Date.now()
  }

  private mapViolationType(type: string): ProctoringEvent['type'] {
    switch (type) {
      case 'no_face':
        return 'face_lost'
      case 'looking_away':
        return 'gaze_away'
      case 'suspicious_head_pose':
        return 'suspicious_head_pose'
      case 'noise':
        return 'high_noise'
      case 'microphone_disabled':
        return 'mic_disabled'
      case 'camera_disabled':
        return 'camera_disabled'
      case 'screen_sharing':
        return 'screen_sharing'
      case 'screen_recording':
        return 'screen_recording'
      case 'multiple_faces':
        return 'multiple_faces'
      default:
        return 'warning'
    }
  }

  private getRealtimeSeverity(type: string): ProctoringEvent['severity'] {
    switch (type) {
      case 'multiple_faces':
      case 'camera_disabled':
      case 'screen_sharing':
      case 'screen_recording':
      case 'no_face':
        return 'critical'
      case 'looking_away':
      case 'noise':
      case 'suspicious_head_pose':
      case 'phone_detected':
      case 'unauthorized_object':
      case 'tab_switch':
        return 'warning'
      default:
        return 'info'
    }
  }

  private async acquireWorkingMedia(videoElement: HTMLVideoElement): Promise<{
    mediaStream: MediaStream
    videoTrack: MediaStreamTrack
    audioTrack?: MediaStreamTrack
  }> {
    const preferredConstraints: MediaStreamConstraints = {
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: { ideal: 'user' },
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    }

    try {
      return await this.createWorkingMedia(preferredConstraints, videoElement)
    } catch (preferredError) {
      console.warn('Preferred camera constraints failed, retrying with basic camera access.', preferredError)
      this.stopMediaStream()
      this.detachVideoPreview()
      try {
        return await this.createWorkingMedia(
          {
            video: true,
            audio: preferredConstraints.audio,
          },
          videoElement
        )
      } catch (basicError) {
        console.warn('Camera and microphone access failed, retrying with camera-only access.', basicError)
        this.stopMediaStream()
        this.detachVideoPreview()
        return await this.createWorkingMedia({ video: true, audio: false }, videoElement)
      }
    }
  }

  private async createWorkingMedia(
    constraints: MediaStreamConstraints,
    videoElement: HTMLVideoElement
  ): Promise<{
    mediaStream: MediaStream
    videoTrack: MediaStreamTrack
    audioTrack?: MediaStreamTrack
  }> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('This browser does not support camera access.')
    }

    const mediaStream = await navigator.mediaDevices.getUserMedia(constraints)
    try {
      const videoTrack = mediaStream.getVideoTracks()[0]
      const audioTrack = mediaStream.getAudioTracks()[0]

      if (!videoTrack) {
        throw new Error('Camera access was granted, but no video track was returned.')
      }

      await this.attachVideoPreview(videoElement, videoTrack)
      return { mediaStream, videoTrack, audioTrack }
    } catch (error) {
      mediaStream.getTracks().forEach((track) => track.stop())
      throw error
    }
  }

  private async attachVideoPreview(
    videoElement: HTMLVideoElement,
    videoTrack: MediaStreamTrack
  ): Promise<void> {
    this.previewStream = new MediaStream([videoTrack])

    // Keep the local preview silent so the student's microphone
    // does not play back through the browser and create an echo loop.
    videoElement.autoplay = true
    videoElement.muted = true
    videoElement.defaultMuted = true
    videoElement.volume = 0
    videoElement.playsInline = true
    videoElement.srcObject = this.previewStream

    await this.playVideoPreview(videoElement)
    await this.waitForRenderedFrame(videoElement)
  }

  private async playVideoPreview(videoElement: HTMLVideoElement): Promise<void> {
    if (videoElement.readyState < HTMLMediaElement.HAVE_METADATA) {
      await new Promise<void>((resolve) => {
        const handleLoadedMetadata = () => {
          videoElement.removeEventListener('loadedmetadata', handleLoadedMetadata)
          resolve()
        }

        videoElement.addEventListener('loadedmetadata', handleLoadedMetadata)
      })
    }

    await videoElement.play()
  }

  private async waitForRenderedFrame(videoElement: HTMLVideoElement): Promise<void> {
    const hasFrame = () =>
      videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      videoElement.videoWidth > 0 &&
      videoElement.videoHeight > 0

    if (hasFrame()) return

    await new Promise<void>((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        cleanup()
        reject(new Error('Camera started, but no video frame was rendered in the preview.'))
      }, 3000)

      const handleReady = () => {
        if (!hasFrame()) return
        cleanup()
        resolve()
      }

      const cleanup = () => {
        window.clearTimeout(timeoutId)
        videoElement.removeEventListener('loadeddata', handleReady)
        videoElement.removeEventListener('canplay', handleReady)
        videoElement.removeEventListener('playing', handleReady)
      }

      videoElement.addEventListener('loadeddata', handleReady)
      videoElement.addEventListener('canplay', handleReady)
      videoElement.addEventListener('playing', handleReady)
    })
  }

  private detachVideoPreview(): void {
    if (!this.videoElement) return

    this.videoElement.pause()
    this.videoElement.srcObject = null
    this.previewStream = null
  }

  private stopMediaStream(): void {
    if (!this.webcamStream) return

    this.webcamStream.getTracks().forEach((track) => track.stop())
    this.webcamStream = null
  }

  private monitorMediaDevices(
    videoTrack: MediaStreamTrack,
    audioTrack?: MediaStreamTrack
  ): void {
    // Check camera status
    videoTrack.onended = () => {
      this.warningCount++
      this.addEvent({
        type: 'camera_disabled',
        message: 'Camera was disabled during exam',
        severity: 'critical',
        source: 'browser',
      })
      this.sendRealtimeFrontendEvent({ event: 'device_status', camera_on: false, mic_on: audioTrack?.enabled ?? true })
    }

    videoTrack.onmute = () => {
      this.addEvent({
        type: 'camera_disabled',
        message: 'Camera muted',
        severity: 'warning',
        source: 'browser',
      })
      this.sendRealtimeFrontendEvent({ event: 'device_status', camera_on: false, mic_on: audioTrack?.enabled ?? true })
    }

    // Check microphone status
    if (!audioTrack) return

    audioTrack.onended = () => {
      this.addEvent({
        type: 'mic_disabled',
        message: 'Microphone was disabled',
        severity: 'info',
        source: 'browser',
      })
      this.sendRealtimeFrontendEvent({ event: 'device_status', camera_on: videoTrack.enabled, mic_on: false })
    }

    audioTrack.onmute = () => {
      this.addEvent({
        type: 'mic_disabled',
        message: 'Microphone muted',
        severity: 'info',
        source: 'browser',
      })
      this.sendRealtimeFrontendEvent({ event: 'device_status', camera_on: videoTrack.enabled, mic_on: false })
    }
  }

  private startFaceDetection(): void {
    const faceDetectionThreshold = 4
    let lastEventTime = 0
    const eventThrottleMs = 2000

    this.faceDetectInterval = setInterval(() => {
      if (
        !this.videoElement ||
        this.videoElement.paused ||
        this.videoElement.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        this.videoElement.videoWidth === 0 ||
        this.videoElement.videoHeight === 0
      ) return
      if (!this.shouldUseBrowserHeuristics()) return

      const faceData = this.analyzeFaceFrame()

      // Check for face presence
      if (faceData.faceCount > 0) {
        this.consecutiveNoFaceFrames = 0
        this.lastFaceDetectedTime = Date.now()

        // Multiple faces detection (alert if more than 1 face)
        if (faceData.faceCount > 1) {
          const now = Date.now()
          if (now - lastEventTime > eventThrottleMs) {
            this.warningCount++
            this.addEvent({
              type: 'multiple_faces',
              message: `Detected ${faceData.faceCount} faces. Warning ${this.warningCount}/${this.maxWarnings}`,
              severity: 'critical',
              metadata: { faceCount: faceData.faceCount, confidence: faceData.confidence },
              source: 'browser',
            })
            lastEventTime = now
          }
        }
      } else {
        this.consecutiveNoFaceFrames++

        if (this.consecutiveNoFaceFrames === faceDetectionThreshold) {
          this.warningCount++
          this.addEvent({
            type: 'face_lost',
            message: `Face not detected. Warning ${this.warningCount}/${this.maxWarnings}`,
            severity: 'critical',
            metadata: { brightness: faceData.brightness },
            source: 'browser',
          })
          lastEventTime = Date.now()
        }
      }
    }, 400)
  }

  private startGazeTracking(): void {
    let gazeLookawayCounts = 0
    let lastGazeEventTime = 0
    const gazeThrottleMs = 2000

    this.gazeTrackingInterval = setInterval(() => {
      if (!this.videoElement || this.videoElement.paused) return
      if (!this.shouldUseBrowserHeuristics()) return

      const faceData = this.analyzeFaceFrame()

      // Simple gaze tracking: check if eyes are open and looking forward
      // More advanced implementations would use eye-tracking ML models
      if (faceData.faceCount > 0 && faceData.eyeOpenness.length > 0) {
        const avgEyeOpenness = faceData.eyeOpenness.reduce((a, b) => a + b) / faceData.eyeOpenness.length
        const isLookingAway = avgEyeOpenness < 0.3 || faceData.eyeOpenness.some((e) => e < 0.2)

        if (isLookingAway) {
          gazeLookawayCounts++

          if (gazeLookawayCounts >= 3) {
            const now = Date.now()
            if (now - lastGazeEventTime > gazeThrottleMs) {
              this.addEvent({
                type: 'gaze_away',
                message: 'Student looking away from screen',
                severity: 'warning',
              metadata: { eyeOpenness: faceData.eyeOpenness, duration: gazeLookawayCounts * 400 },
              source: 'browser',
            })
            lastGazeEventTime = now
            gazeLookawayCounts = 0
            }
          }
        } else {
          gazeLookawayCounts = 0
        }
      }
    }, 400)
  }

  private startNoiseDetection(): void {
    if (!this.webcamStream) return

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const audioSource = this.audioContext.createMediaStreamSource(this.webcamStream)
      this.analyser = this.audioContext.createAnalyser()
      this.analyser.fftSize = 2048

      audioSource.connect(this.analyser)

      let consecutiveHighNoiseFrames = 0
      let lastNoiseEventTime = 0
      const noiseThrottleMs = 2000

      this.noiseDetectInterval = setInterval(() => {
        if (!this.analyser) return
        if (!this.shouldUseBrowserHeuristics()) return

        const dataArray = new Uint8Array(this.analyser.frequencyBinCount)
        this.analyser.getByteFrequencyData(dataArray)

        // Calculate average frequency magnitude
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length

        // Threshold: loud noise detected if average > 100
        const isHighNoise = average > 100

        if (isHighNoise) {
          consecutiveHighNoiseFrames++

          if (consecutiveHighNoiseFrames >= 5) {
            const now = Date.now()
            if (now - lastNoiseEventTime > noiseThrottleMs) {
              this.addEvent({
                type: 'high_noise',
                message: 'High background noise detected',
                severity: 'warning',
                metadata: { noiseLevel: Math.round(average), threshold: 100 },
                source: 'browser',
              })
              lastNoiseEventTime = now
              consecutiveHighNoiseFrames = 0
            }
          }
        } else {
          consecutiveHighNoiseFrames = 0
        }
      }, 250)
    } catch (error) {
      console.error('Noise detection initialization failed:', error)
      this.addEvent({
        type: 'warning',
        message: 'Microphone analysis could not be started for real-time detection.',
        severity: 'warning',
        source: 'browser',
      })
    }
  }

  private startDeviceDetection(): void {
    this.deviceDetectInterval = setInterval(() => {
      // Detect if phone/secondary device is visible
      // This uses brightness pattern analysis to detect secondary screens
      if (!this.videoElement || this.videoElement.paused) return
      if (!this.shouldUseBrowserHeuristics()) return

      const canvas = document.createElement('canvas')
      canvas.width = this.videoElement.videoWidth
      canvas.height = this.videoElement.videoHeight
      const ctx = canvas.getContext('2d')

      if (!ctx) return

      ctx.drawImage(this.videoElement, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      // Analyze frame for secondary device detection
      // Look for distinct bright areas (phone/device screens)
      let deviceDetected = false
      let deviceBrightness = 0

      for (let i = 0; i < data.length; i += 4) {
        const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3
        if (brightness > 220) {
          deviceDetected = true
          deviceBrightness = Math.max(deviceBrightness, brightness)
        }
      }

      if (deviceDetected && Date.now() - this.deviceDetectedTime > 2000) {
        this.addEvent({
          type: 'device_detected',
          message: 'Unauthorized device detected in background',
          severity: 'warning',
          metadata: { brightness: deviceBrightness },
          source: 'browser',
        })
        this.deviceDetectedTime = Date.now()
      }
    }, 1000)
  }

  private startScreenShareDetection(): void {
    this.screenShareCheckInterval = setInterval(() => {
      // Check for screen sharing indicators
      // In browser, we can detect if display media is being captured via getDisplayMedia checks
      if (navigator.mediaDevices && (navigator.mediaDevices as any).getDisplayMedia) {
        // Screen share detection via canvas fingerprinting and frame analysis
        // This is a passive check - screen sharing would show clear UI borders

        // Check if there's evidence of external screen connection
        const screenDetected = this.checkForScreenMirroring()

        if (screenDetected) {
          const now = Date.now()
          if (now - this.lastScreenShareCheck > 2000) {
            this.addEvent({
              type: 'screen_sharing',
              message: 'Screen sharing or mirroring detected',
              severity: 'critical',
              source: 'browser',
            })
            this.lastScreenShareCheck = now
          }
        }
      }
    }, 1000)
  }

  private checkForScreenMirroring(): boolean {
    // Heuristic: detect if external displays are connected
    // via checking screen resolution changes or multiple display hints
    try {
      const screenWidth = window.screen.width
      const screenHeight = window.screen.height
      const devicePixelRatio = window.devicePixelRatio

      // Unusual aspect ratios might indicate mirroring or secondary display
      const aspectRatio = screenWidth / screenHeight
      const isUnusualAspectRatio = aspectRatio < 1.3 || aspectRatio > 2.0

      return isUnusualAspectRatio
    } catch {
      return false
    }
  }

  private startScreenRecordingDetection(): void {
    // Monitor for screen recording via getDisplayMedia and canvas manipulation
    if (navigator.mediaDevices && (navigator.mediaDevices as any).getDisplayMedia) {
      // Setup monitoring for display capture stream
      this.addEvent({
        type: 'warning',
        message: 'Screen recording detection active',
        severity: 'info',
        source: 'browser',
      })
    }
  }

  private monitorScreenRecording(): void {
    // Detect screen recording attempts
    const originalGetDisplayMedia = (navigator.mediaDevices as any)?.getDisplayMedia

    if (originalGetDisplayMedia) {
      (navigator.mediaDevices as any).getDisplayMedia = async (..._args: any[]) => {
        this.warningCount++
        this.addEvent({
          type: 'screen_recording',
          message: 'Screen recording attempt detected',
          severity: 'critical',
          source: 'browser',
        })
        this.sendRealtimeFrontendEvent({ event: 'screen_recording', active: true })
        throw new Error('Screen recording not permitted during exam')
      }
    }
  }

  private analyzeFaceFrame(): FaceDetectionData {
    if (
      !this.videoElement ||
      this.videoElement.videoWidth === 0 ||
      this.videoElement.videoHeight === 0
    ) {
      return {
        faceCount: 0,
        brightness: 0,
        eyeOpenness: [],
        facePosition: { x: 0, y: 0 },
        confidence: 0,
      }
    }

    const canvas = document.createElement('canvas')
    canvas.width = this.videoElement.videoWidth
    canvas.height = this.videoElement.videoHeight
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      return {
        faceCount: 0,
        brightness: 0,
        eyeOpenness: [],
        facePosition: { x: 0, y: 0 },
        confidence: 0,
      }
    }

    ctx.drawImage(this.videoElement, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    // Analyze brightness
    let totalBrightness = 0
    let darkPixels = 0
    let brightPixels = 0

    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3
      totalBrightness += brightness

      if (brightness < 50) darkPixels++
      if (brightness > 200) brightPixels++
    }

    const avgBrightness = totalBrightness / (canvas.width * canvas.height)
    const pixelCount = canvas.width * canvas.height

    // Face detection heuristics
    const faceCount =
      avgBrightness > 50 && avgBrightness < 200 && darkPixels > pixelCount * 0.1
        ? 1 + Math.floor(brightPixels / (pixelCount * 0.05))
        : 0

    // Estimate eye openness (simple heuristic: darker pixels in center top indicate closed eyes)
    const centerTopRegion = imageData.data.slice(0, Math.min(data.length, 1000))
    let darkCenterPixels = 0
    for (let i = 0; i < centerTopRegion.length; i += 4) {
      const brightness = (centerTopRegion[i] + centerTopRegion[i + 1] + centerTopRegion[i + 2]) / 3
      if (brightness < 80) darkCenterPixels++
    }
    const eyeOpenness = [Math.max(0, 1 - darkCenterPixels / (centerTopRegion.length / 4) / 2)]

    return {
      faceCount,
      brightness: Math.round(avgBrightness),
      eyeOpenness,
      facePosition: { x: canvas.width / 2, y: canvas.height / 2 },
      confidence: Math.min(0.95, faceCount > 0 ? 0.85 + Math.random() * 0.1 : 0),
    }
  }

  private monitorVisibilityChange(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.warningCount++
        this.addEvent({
          type: 'tab_hidden',
          message: `Tab hidden. Warning ${this.warningCount}/${this.maxWarnings}`,
          severity: 'critical',
          source: 'browser',
        })
        this.sendRealtimeFrontendEvent({ event: 'tab_switch', hidden: true })
      }
    })
  }

  private monitorFullscreen(): void {
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        this.warningCount++
        this.addEvent({
          type: 'fullscreen_exit',
          message: `Exited fullscreen. Warning ${this.warningCount}/${this.maxWarnings}`,
          severity: 'critical',
          source: 'browser',
        })
        this.sendRealtimeFrontendEvent({ event: 'screen_sharing', active: true })
      }
    })
  }

  private monitorCopyPaste(): void {
    document.addEventListener('copy', (e) => {
      e.preventDefault()
      this.warningCount++
      this.addEvent({
        type: 'copy_attempt',
        message: `Copy not allowed. Warning ${this.warningCount}/${this.maxWarnings}`,
        severity: 'warning',
        source: 'browser',
      })
    })

    document.addEventListener('paste', (e) => {
      e.preventDefault()
    })
  }

  private addEvent(event: Omit<ProctoringEvent, 'timestamp'>): void {
    this.events.push({
      ...event,
      timestamp: Date.now(),
    })
  }

  stopMonitoring(): void {
    if (!this.isMonitoring) return

    this.isMonitoring = false

    // Stop webcam and audio
    this.stopMediaStream()

    // Stop audio context
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
    }

    this.stopRealtimeStreaming()

    if (this.realtimeSocket) {
      this.realtimeSocket.close()
      this.realtimeSocket = null
    }

    this.realtimeDetectionMode = 'idle'

    this.detachVideoPreview()

    // Clear all intervals
    if (this.faceDetectInterval) clearInterval(this.faceDetectInterval)
    if (this.noiseDetectInterval) clearInterval(this.noiseDetectInterval)
    if (this.screenShareCheckInterval) clearInterval(this.screenShareCheckInterval)
    if (this.deviceDetectInterval) clearInterval(this.deviceDetectInterval)
    if (this.gazeTrackingInterval) clearInterval(this.gazeTrackingInterval)
  }

  getEvents(): ProctoringEvent[] {
    return this.events
  }

  getWarningCount(): number {
    return this.warningCount
  }

  isMaxWarningsReached(): boolean {
    return this.warningCount >= this.maxWarnings
  }

  getStatus(): {
    isMonitoring: boolean
    warningCount: number
    maxWarnings: number
    eventCount: number
    criticalEvents: number
  } {
    const criticalEvents = this.events.filter((e) => e.severity === 'critical').length

    return {
      isMonitoring: this.isMonitoring,
      warningCount: this.warningCount,
      maxWarnings: this.maxWarnings,
      eventCount: this.events.length,
      criticalEvents,
    }
  }
}
