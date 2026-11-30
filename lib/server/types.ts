export interface StoredQuestion {
  id: string
  text: string
  options: string[]
  correctAnswer: number
  marks: number
}

export interface StoredExam {
  id: string
  title: string
  subject: string
  description: string
  instructions?: string
  duration: number
  totalMarks: number
  passingMarks: number
  questions: StoredQuestion[]
  status: "active" | "upcoming" | "completed"
  startDate: string
  endDate: string
  createdBy: string
  isCustom?: boolean
}

export interface StoredSubmissionAnswer {
  questionId: string
  selectedOption: string | null
  timeSpent: number
}

export interface StoredProctoringEvent {
  type: string
  timestamp: number
  severity: "info" | "warning" | "critical"
  message: string
}

export interface StoredSubmission {
  examId: string
  studentId: number
  answers: StoredSubmissionAnswer[]
  score: number
  submittedAt: number
  proctoringEvents: StoredProctoringEvent[]
}

export interface StoredViolation {
  examId: string
  studentId: number
  type: string
  timestamp: string
  message: string
}

export interface StoredStudent {
  id: number
  name: string
  email: string
  password: string
  enrollmentNumber: string
  department: string
  semester: number
  role: "student"
  avatar: string
  joinDate: string
  status: "active" | "inactive"
}

export interface StoreData {
  customExams: StoredExam[]
  deletedExamIds: string[]
  customStudents: StoredStudent[]
  deletedStudentIds: number[]
  submissions: StoredSubmission[]
  violations: StoredViolation[]
}
