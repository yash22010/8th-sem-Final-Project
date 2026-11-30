import { mulberry32 } from "./seed"
import { sampleExams } from "./exams"

export interface Submission {
  id: string
  studentId: number
  examId: string
  score: number
  totalMarks: number
  percentage: number
  passed: boolean
  timeTaken: number // minutes
  submittedAt: string
  answers: Record<string, number> // questionId -> selected option index
  violations: number
}

// Generate deterministic submissions for reports
export function getSubmissionsForExam(examId: string, count: number = 200): Submission[] {
  const exam = sampleExams.find((e) => e.id === examId)
  if (!exam) return []

  const submissions: Submission[] = []
  const rng = mulberry32(examId.charCodeAt(examId.length - 1) * 31)

  for (let i = 0; i < count; i++) {
    const studentId = Math.floor(rng() * 20000) + 1
    const correctPercentage = 0.3 + rng() * 0.6 // 30% to 90% correct
    const score = Math.round(exam.totalMarks * correctPercentage)
    const percentage = Math.round((score / exam.totalMarks) * 100)
    const timeTaken = Math.floor(exam.duration * (0.5 + rng() * 0.5))
    const violations = rng() > 0.85 ? Math.floor(rng() * 3) + 1 : 0

    const dayOffset = Math.floor(rng() * 180)
    const submittedDate = new Date(2026, 0, 1 + dayOffset)

    const answers: Record<string, number> = {}
    exam.questions.forEach((q) => {
      if (rng() > 0.05) {
        // 95% chance of answering
        answers[q.id] = rng() < correctPercentage ? q.correctAnswer : Math.floor(rng() * 4)
      }
    })

    submissions.push({
      id: `sub-${examId}-${i}`,
      studentId,
      examId,
      score,
      totalMarks: exam.totalMarks,
      percentage,
      passed: score >= exam.passingMarks,
      timeTaken,
      submittedAt: submittedDate.toISOString(),
      answers,
      violations,
    })
  }

  return submissions
}

export function getExamStats() {
  return sampleExams.map((exam) => {
    const subs = getSubmissionsForExam(exam.id, 300)
    const avgScore = subs.reduce((a, s) => a + s.percentage, 0) / subs.length
    const passCount = subs.filter((s) => s.passed).length

    return {
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      totalSubmissions: subs.length,
      averageScore: Math.round(avgScore),
      passRate: Math.round((passCount / subs.length) * 100),
      highestScore: Math.max(...subs.map((s) => s.percentage)),
      lowestScore: Math.min(...subs.map((s) => s.percentage)),
    }
  })
}

export function getStudentSubmissions(studentId: number): Submission[] {
  const rng = mulberry32(studentId * 1009)
  const numExams = Math.floor(rng() * 5) + 1

  const submissions: Submission[] = []
  const examIndices = new Set<number>()

  while (examIndices.size < Math.min(numExams, sampleExams.length)) {
    examIndices.add(Math.floor(rng() * sampleExams.length))
  }

  Array.from(examIndices).forEach((idx, i) => {
    const exam = sampleExams[idx]
    const correctPercentage = 0.3 + rng() * 0.6
    const score = Math.round(exam.totalMarks * correctPercentage)
    const percentage = Math.round((score / exam.totalMarks) * 100)
    const timeTaken = Math.floor(exam.duration * (0.5 + rng() * 0.5))

    const dayOffset = Math.floor(rng() * 180)
    const submittedDate = new Date(2026, 0, 1 + dayOffset)

    const answers: Record<string, number> = {}
    exam.questions.forEach((q) => {
      if (rng() > 0.05) {
        answers[q.id] = rng() < correctPercentage ? q.correctAnswer : Math.floor(rng() * 4)
      }
    })

    submissions.push({
      id: `sub-${exam.id}-student-${studentId}-${i}`,
      studentId,
      examId: exam.id,
      score,
      totalMarks: exam.totalMarks,
      percentage,
      passed: score >= exam.passingMarks,
      timeTaken,
      submittedAt: submittedDate.toISOString(),
      answers,
      violations: rng() > 0.9 ? Math.floor(rng() * 2) + 1 : 0,
    })
  })

  return submissions
}

export function getRecentActivity(count: number = 10) {
  const activities: { type: string; message: string; time: string }[] = []
  const rng = mulberry32(42)

  const types = ["submission", "login", "exam_created", "violation"]
  const names = ["Aarav Patel", "Vivaan Sharma", "Ananya Singh", "Prisha Kumar", "Arjun Gupta", "Diya Verma", "Ishaan Joshi", "Kavya Mehta"]

  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(rng() * types.length)]
    const name = names[Math.floor(rng() * names.length)]
    const hoursAgo = Math.floor(rng() * 48)

    let message = ""
    switch (type) {
      case "submission":
        message = `${name} submitted ${sampleExams[Math.floor(rng() * sampleExams.length)].title}`
        break
      case "login":
        message = `${name} logged into the portal`
        break
      case "exam_created":
        message = `New exam "${sampleExams[Math.floor(rng() * sampleExams.length)].title}" was scheduled`
        break
      case "violation":
        message = `Proctoring alert for ${name} during examination`
        break
    }

    activities.push({
      type,
      message,
      time: `${hoursAgo}h ago`,
    })
  }

  return activities
}
