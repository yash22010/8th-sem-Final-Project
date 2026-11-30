export interface Question {
  id: string
  question: string
  options: string[]
  correctOption: string
  marks: number
}

export interface Exam {
  id: string
  title: string
  subject: string
  description: string
  instructions?: string
  duration: number
  totalMarks: number
  passingMarks: number
  startDate: string
  endDate: string
  status: "active" | "upcoming" | "completed"
  createdBy: string
  isCustom?: boolean
  requiresProctoring: boolean
  questions: Question[]
}

export interface SubmissionAnswer {
  questionId: string
  selectedOption: string | null
  timeSpent: number
}

export interface ProctoringEvent {
  type: string
  timestamp: number
  severity: "info" | "warning" | "critical"
  message: string
  source?: "browser" | "ai-service"
}

export interface SubmissionResult {
  examId: string
  studentId: number
  answers: SubmissionAnswer[]
  score: number
  submittedAt: number
  proctoringEvents: ProctoringEvent[]
}
