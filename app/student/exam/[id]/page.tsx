'use client'

import { useAuth } from '@/lib/auth'
import { useRouter, useParams } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { getExamById, submitExam, getStudentSubmission } from '@/lib/exam-store'
import { ProctoringMonitor } from '@/lib/proctoring'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, AlertTriangle, Camera, Clock, CheckCircle } from 'lucide-react'
import type { Exam } from '@/lib/types'

interface Answer {
  questionId: string
  selectedOption: string | null
  timeSpent: number
}

function getExamTimerKey(studentId: string | number, examId: string): string {
  return `exam-timer:${studentId}:${examId}`
}

function getRemainingSeconds(endAt: number): number {
  return Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
}

export default function ExamPage() {
  const { user } = useAuth()
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string

  const [exam, setExam] = useState<Exam | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [proctorWarnings, setProctoringWarnings] = useState(0)
  const [proctoringActive, setProctoringActive] = useState(false)
  const [proctoringInitializing, setProctoringInitializing] = useState(false)
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
  const [showWarning, setShowWarning] = useState(false)
  const [warningMessage, setWarningMessage] = useState('')
  const [proctoringEvents, setProctoringEvents] = useState<any[]>([])

  const proctoringMonitorRef = useRef<ProctoringMonitor | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const timerEndAtRef = useRef<number | null>(null)

  // Load exam and check submission status
  useEffect(() => {
    if (!user || user.role !== 'student') {
      router.push('/login')
      return
    }

    const load = async () => {
      const loadedExam = await getExamById(examId)
      if (!loadedExam) {
        router.push('/student/dashboard')
        return
      }

      const existing = await getStudentSubmission(user.id, examId)
      if (existing) {
        setSubmitted(true)
        router.push(`/student/results/${examId}`)
        return
      }

      const timerKey = getExamTimerKey(user.id, examId)
      const storedEndAt = Number(window.localStorage.getItem(timerKey))
      const now = Date.now()
      const endAt = Number.isFinite(storedEndAt) && storedEndAt > now
        ? storedEndAt
        : now + loadedExam.duration * 60 * 1000

      window.localStorage.setItem(timerKey, String(endAt))
      timerEndAtRef.current = endAt

      setExam(loadedExam)
      if (loadedExam.requiresProctoring) {
        setShowWarning(false)
        setWarningMessage('')
        setProctoringInitializing(true)
        setProctoringActive(true)
      }
      setTimeRemaining(getRemainingSeconds(endAt))
      setAnswers(
        loadedExam.questions.map((q) => ({
          questionId: q.id,
          selectedOption: null,
          timeSpent: 0,
        }))
      )
      setLoading(false)
    }

    load()
  }, [user, router, examId])

  // Start proctoring
  useEffect(() => {
    if (!exam || !proctoringActive || !videoElement) return

    const startProctoring = async () => {
      try {
        proctoringMonitorRef.current = new ProctoringMonitor()
        await proctoringMonitorRef.current.startMonitoring(videoElement, {
          examId: exam.id,
          studentId: user?.id,
        })
        setProctoringInitializing(false)
      } catch (error) {
        console.error('Proctoring failed to start:', error)
        const permissionDenied =
          error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')

        setWarningMessage(
          permissionDenied
            ? 'Camera or microphone permission was denied. Allow access for localhost in your browser settings, then click Retry Webcam.'
            : 'Unable to start proctoring. Please check that your camera and microphone are connected, then click Retry Webcam.'
        )
        setShowWarning(true)
        setProctoringInitializing(false)
        setProctoringActive(false)
      }
    }

    startProctoring()

    return () => {
      if (proctoringMonitorRef.current) {
        proctoringMonitorRef.current.stopMonitoring()
        proctoringMonitorRef.current = null
      }
    }
  }, [exam, proctoringActive, user?.id, videoElement])

  const handleSubmit = async () => {
    if (!exam || !user) return
    if (submitted) return

    let score = 0
    exam.questions.forEach((question, index) => {
      if (answers[index]?.selectedOption === question.correctOption) {
        score += question.marks
      }
    })

    const proctoringEvents = proctoringMonitorRef.current?.getEvents() || []
    await submitExam(user.id, exam.id, answers, score, proctoringEvents)
    window.localStorage.removeItem(getExamTimerKey(user.id, exam.id))

    setSubmitted(true)
    router.push(`/student/results/${exam.id}`)
  }

  // Timer
  useEffect(() => {
    if (!exam || submitted) return

    const updateTimeRemaining = () => {
      const endAt = timerEndAtRef.current
      if (!endAt) return

      const remaining = getRemainingSeconds(endAt)
      setTimeRemaining(remaining)

      if (remaining <= 0) {
        if (timerRef.current) clearInterval(timerRef.current)
        void handleSubmit()
      }
    }

    updateTimeRemaining()
    timerRef.current = setInterval(() => {
      updateTimeRemaining()
    }, 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [exam, submitted, handleSubmit])

  // Monitor proctoring events
  useEffect(() => {
    if (!proctoringActive) return

    const checkInterval = setInterval(() => {
      const monitor = proctoringMonitorRef.current
      const status = monitor?.getStatus()
      if (status) {
        setProctoringWarnings(status.warningCount)
        
        // Update proctoring events list
        const events = monitor?.getEvents() ?? []
        setProctoringEvents(events)

        // Show warning for critical events
        if (status.criticalEvents > 0) {
          const criticalEvents = events.filter((e) => e.severity === 'critical')
          if (criticalEvents.length > 0) {
            const lastCritical = criticalEvents[criticalEvents.length - 1]
            setWarningMessage(lastCritical.message)
            setShowWarning(true)
          }
        }

        if (monitor?.isMaxWarningsReached()) {
          setWarningMessage('Maximum warnings reached. Exam will be submitted.')
          setShowWarning(true)
          setTimeout(() => handleSubmit(), 2000)
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [proctoringActive, handleSubmit])

  const handleAnswerSelect = (selectedOption: string) => {
    const newAnswers = [...answers]
    newAnswers[currentQuestionIndex].selectedOption = selectedOption
    setAnswers(newAnswers)
  }

  const handleNext = () => {
    if (exam && currentQuestionIndex < exam.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
    }
  }

  if (loading || !exam) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading exam...</p>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Redirecting to results...</p>
      </div>
    )
  }

  const currentQuestion = exam.questions[currentQuestionIndex]
  const currentAnswer = answers[currentQuestionIndex]
  const progress = ((currentQuestionIndex + 1) / exam.questions.length) * 100
  const minutes = Math.floor(timeRemaining / 60)
  const seconds = timeRemaining % 60

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 border-b bg-card">
        <div className="flex items-center justify-between p-4 max-w-7xl mx-auto">
          <div>
            <h1 className="text-2xl font-bold">{exam.title}</h1>
            <p className="text-sm text-muted-foreground">{currentQuestionIndex + 1} of {exam.questions.length} questions</p>
          </div>

          <div className="flex items-center gap-6">
            {exam.requiresProctoring && (
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5" />
                <span className="text-sm font-medium">
                  {proctoringActive ? (proctoringInitializing ? 'Starting Camera' : 'Recording') : 'Not Started'}
                </span>
                {proctoringActive && !proctoringInitializing && <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />}
              </div>
            )}

            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg font-bold ${
              timeRemaining < 300 ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
            }`}>
              <Clock className="w-5 h-5" />
              {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 p-4 max-w-7xl mx-auto py-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Main Content */}
        <div className="space-y-6">
          {/* Warnings */}
          {showWarning && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{warningMessage}</AlertDescription>
            </Alert>
          )}

          {exam.instructions && (
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="whitespace-pre-line">{exam.instructions}</AlertDescription>
            </Alert>
          )}

          {exam.requiresProctoring && proctoringInitializing && (
            <Alert className="mb-4 border-blue-200 bg-blue-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-blue-900">
                This exam requires proctoring. Your webcam is starting automatically.
              </AlertDescription>
            </Alert>
          )}

          {exam.requiresProctoring && !proctoringActive && !proctoringInitializing && (
            <Alert className="mb-4 border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-orange-900">
                This exam requires proctoring. Automatic camera startup failed, so please retry webcam access.
              </AlertDescription>
            </Alert>
          )}

          {/* Question */}
          <Card>
            <CardContent className="p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold mb-4">{currentQuestion.question}</h2>
                <Progress value={progress} className="mb-4" />
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = currentAnswer?.selectedOption === option
                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswerSelect(option)}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-primary bg-primary' : 'border-muted-foreground'
                        }`}>
                          {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                        <span className={isSelected ? 'font-semibold' : ''}>{option}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-between gap-3">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
            >
              Previous
            </Button>

            {currentQuestionIndex === exam.questions.length - 1 ? (
              <Button
                onClick={handleSubmit}
                className="px-8"
                size="lg"
              >
                Submit Exam
              </Button>
            ) : (
              <Button onClick={handleNext}>
                Next
              </Button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          {exam.requiresProctoring && (
            <Card className="overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">Face Detection</h3>
                    <p className="text-xs text-muted-foreground">
                      {proctoringInitializing
                        ? 'Starting your camera automatically'
                        : 'Keep your face visible during the exam'}
                    </p>
                  </div>
                  {proctoringActive && !proctoringInitializing && (
                    <span className={`px-2 py-1 rounded text-[11px] font-medium ${
                      proctorWarnings > 0
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      Warnings: {proctorWarnings}/3
                    </span>
                  )}
                </div>

                {!proctoringActive ? (
                  <Button
                    onClick={() => {
                      setShowWarning(false)
                      setWarningMessage('')
                      setProctoringInitializing(true)
                      setProctoringActive(true)
                    }}
                    className="w-full"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Retry Webcam
                  </Button>
                ) : (
                  <>
                    <video
                      ref={setVideoElement}
                      className="aspect-video w-full rounded-lg border bg-black object-cover [transform:scaleX(-1)]"
                      autoPlay
                      muted
                      playsInline
                    />
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {proctoringInitializing ? 'Starting camera...' : 'Camera Active'}
                      </span>
                      <span className="text-muted-foreground">
                        {proctoringInitializing ? 'Waiting for webcam access' : 'Live Preview'}
                      </span>
                    </div>

                    {!proctoringInitializing && proctoringEvents.length > 0 && (
                      <div className="border-t pt-3 space-y-2 max-h-52 overflow-y-auto">
                        <h4 className="text-[11px] font-semibold text-muted-foreground uppercase">Recent Events</h4>
                        {proctoringEvents.slice(-4).reverse().map((event, idx) => (
                          <div
                            key={idx}
                            className={`rounded-md border p-2 text-xs ${
                              event.severity === 'critical'
                                ? 'border-red-200 bg-red-50 text-red-700'
                                : event.severity === 'warning'
                                ? 'border-yellow-200 bg-yellow-50 text-yellow-700'
                                : 'border-blue-200 bg-blue-50 text-blue-700'
                            }`}
                          >
                            <div className="font-semibold">{event.type.replace(/_/g, ' ')}</div>
                            <div className="text-[10px] uppercase tracking-wide opacity-75">
                              {event.source === 'ai-service' ? 'AI Service' : 'Browser Monitor'}
                            </div>
                            <div className="opacity-90">{event.message}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-semibold">Questions</h3>
                  <p className="text-xs text-muted-foreground">
                    Jump to any question from here
                  </p>
                </div>
                <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                  {currentQuestionIndex + 1}/{exam.questions.length}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {exam.questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`aspect-square rounded-lg font-semibold text-sm transition-all ${
                      idx === currentQuestionIndex
                        ? 'bg-primary text-white'
                        : answers[idx]?.selectedOption
                        ? 'bg-green-100 text-green-800 hover:bg-green-200'
                        : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-300" />
                  <span>Not Answered</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
