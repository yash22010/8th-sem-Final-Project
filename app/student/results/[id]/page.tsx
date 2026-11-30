'use client'

import { useAuth } from '@/lib/auth'
import { useRouter, useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getExamById, getStudentSubmission } from '@/lib/exam-store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle, XCircle, Clock, Award, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import type { Exam } from '@/lib/types'

interface SubmissionResult {
  examId: string
  studentId: number
  answers: Array<{
    questionId: string
    selectedOption: string | null
    timeSpent: number
  }>
  score: number
  submittedAt: number
  proctoringEvents: Array<{
    type: string
    timestamp: number
    severity: string
    message: string
  }>
}

function formatLocalDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

export default function ResultsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string

  const [exam, setExam] = useState<Exam | null>(null)
  const [submission, setSubmission] = useState<SubmissionResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user || user.role !== 'student') {
      router.push('/login')
      return
    }

    const load = async () => {
      const [loadedExam, loadedSubmission] = await Promise.all([
        getExamById(examId),
        getStudentSubmission(user.id, examId),
      ])

      if (!loadedExam || !loadedSubmission) {
        router.push('/student/dashboard')
        return
      }

      setExam(loadedExam)
      setSubmission(loadedSubmission)
      setLoading(false)
    }

    load()
  }, [user, router, examId])

  if (loading || !exam || !submission) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading results...</p>
      </div>
    )
  }

  const percentage = (submission.score / exam.totalMarks) * 100
  const isPassed = percentage >= 40
  const answers = submission.answers

  // Group proctoring events by severity
  const criticalEvents = submission.proctoringEvents.filter((e) => e.severity === 'critical')
  const warningEvents = submission.proctoringEvents.filter((e) => e.severity === 'warning')

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <h1 className="text-4xl font-bold">Exam Results</h1>
        <p className="text-muted-foreground">Your performance summary for {exam.title}</p>
      </div>

      {/* Score Card */}
      <Card className="overflow-hidden border-2">
        <CardContent className="p-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
            <div className={`p-8 ${isPassed ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950' : 'bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950'}`}>
              <div className="space-y-6">
                <div>
                  {isPassed ? (
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                      <span className="font-semibold text-green-600 dark:text-green-400">PASSED</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                      <span className="font-semibold text-red-600 dark:text-red-400">NOT PASSED</span>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-6xl font-bold">{percentage.toFixed(1)}%</p>
                  <p className="text-muted-foreground mt-2">Scoring</p>
                </div>

                <div className="space-y-2">
                  <Progress value={percentage} className="h-3" />
                  <p className="text-sm text-muted-foreground">
                    {submission.score} out of {exam.totalMarks} marks
                  </p>
                </div>
              </div>
            </div>

            <div className="p-8 bg-muted/50">
              <div className="space-y-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Submitted</p>
                  <p className="text-lg font-semibold">
                    {formatLocalDateTime(submission.submittedAt)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Questions</p>
                    <p className="text-2xl font-bold">{exam.questions.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Duration</p>
                    <p className="text-2xl font-bold">{exam.duration} mins</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Passing Score</p>
                  <p className="text-lg font-semibold">40% ({(exam.totalMarks * 0.4).toFixed(0)} marks)</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Answer Review */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Answer Review</h2>
        <div className="space-y-3">
          {exam.questions.map((question, idx) => {
            const answer = answers[idx]
            const isCorrect = answer?.selectedOption === question.correctOption
            return (
              <Card key={question.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">
                        Question {idx + 1}: {question.question}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Marks: {question.marks}
                      </p>
                    </div>
                    {isCorrect ? (
                      <Badge className="ml-2 bg-green-100 text-green-800">Correct</Badge>
                    ) : answer?.selectedOption ? (
                      <Badge variant="destructive" className="ml-2">Wrong</Badge>
                    ) : (
                      <Badge variant="secondary" className="ml-2">Not Answered</Badge>
                    )}
                  </div>

                  <div className="space-y-2">
                    {question.options.map((option, optIdx) => {
                      const isSelected = answer?.selectedOption === option
                      const isCorrectOption = option === question.correctOption

                      return (
                        <div
                          key={optIdx}
                          className={`p-3 rounded-lg border-2 ${
                            isCorrectOption
                              ? 'border-green-500 bg-green-50 dark:bg-green-950'
                              : isSelected && !isCorrect
                              ? 'border-red-500 bg-red-50 dark:bg-red-950'
                              : isSelected
                              ? 'border-green-500 bg-green-50 dark:bg-green-950'
                              : 'border-border'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {isCorrectOption && <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />}
                            {isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />}
                            <span className={isSelected || isCorrectOption ? 'font-semibold' : ''}>
                              {option}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Proctoring Summary */}
      {exam.requiresProctoring && (
        <div>
          <h2 className="text-2xl font-bold mb-4">Proctoring Summary</h2>
          
          {submission.proctoringEvents.length === 0 ? (
            <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
              <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-900 dark:text-green-100">
                No proctoring incidents. Exam taken with proper adherence to guidelines.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-6">
              {/* Event Type Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { type: 'face_lost', label: 'Face Lost', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                  { type: 'multiple_faces', label: 'Multiple Faces', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                  { type: 'gaze_away', label: 'Gaze Away', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-100' },
                  { type: 'device_detected', label: 'Device Detected', color: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-100' },
                  { type: 'high_noise', label: 'High Noise', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-100' },
                  { type: 'tab_hidden', label: 'Tab Hidden', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                  { type: 'copy_attempt', label: 'Copy Attempt', color: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-100' },
                  { type: 'screen_recording', label: 'Screen Recording', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                  { type: 'screen_sharing', label: 'Screen Sharing', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                  { type: 'camera_disabled', label: 'Camera Disabled', color: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-100' },
                ].map(({ type, label, color }) => {
                  const count = submission.proctoringEvents.filter((e) => e.type === type).length
                  return count > 0 ? (
                    <Card key={type}>
                      <CardContent className="p-4">
                        <p className="text-sm text-muted-foreground mb-1">{label}</p>
                        <p className={`text-2xl font-bold px-3 py-1 rounded-lg ${color}`}>{count}</p>
                      </CardContent>
                    </Card>
                  ) : null
                })}
              </div>

              {/* Alert Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {criticalEvents.length > 0 && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{criticalEvents.length}</strong> critical incidents detected
                    </AlertDescription>
                  </Alert>
                )}

                {warningEvents.length > 0 && (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{warningEvents.length}</strong> warnings recorded
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {/* Detailed Incident Log */}
              <Card>
                <CardHeader>
                  <CardTitle>Incident Log</CardTitle>
                  <CardDescription>Timeline of all proctoring events during the exam</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {submission.proctoringEvents.map((event, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border-l-4 ${
                          event.severity === 'critical'
                            ? 'border-red-500 bg-red-50 dark:bg-red-950'
                            : event.severity === 'warning'
                            ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950'
                            : 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-sm">
                              {event.type.replace(/_/g, ' ').toUpperCase()}
                            </p>
                            <p className="text-sm mt-1">{event.message}</p>
                          </div>
                          <Badge
                            className={`ml-2 whitespace-nowrap ${
                              event.severity === 'critical'
                                ? 'bg-red-200 text-red-800 dark:bg-red-700 dark:text-red-200'
                                : event.severity === 'warning'
                                ? 'bg-yellow-200 text-yellow-800 dark:bg-yellow-700 dark:text-yellow-200'
                                : 'bg-blue-200 text-blue-800 dark:bg-blue-700 dark:text-blue-200'
                            }`}
                          >
                            {event.severity}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatLocalDateTime(event.timestamp)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <Button asChild>
          <Link href="/student/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
