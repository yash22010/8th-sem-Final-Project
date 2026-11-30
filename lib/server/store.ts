import { promises as fs } from "fs"
import path from "path"
import { authenticateAdmin } from "@/lib/data/admins"
import { sampleExams } from "@/lib/data/exams"
import {
  authenticateStudent,
  getDepartments,
  getStudent,
  getStudents,
  getStudentsByDepartment,
  getTotalStudents,
  type Student,
} from "@/lib/data/students"
import type {
  StoreData,
  StoredExam,
  StoredProctoringEvent,
  StoredSubmission,
  StoredSubmissionAnswer,
  StoredStudent,
  StoredViolation,
} from "@/lib/server/types"

const DATA_DIR = path.join(process.cwd(), ".data")
const DATA_FILE = path.join(DATA_DIR, "store.json")

const EMPTY_STORE: StoreData = {
  customExams: [],
  deletedExamIds: [],
  customStudents: [],
  deletedStudentIds: [],
  submissions: [],
  violations: [],
}

const BUILT_IN_STUDENT_COUNT = getTotalStudents()

function toStoredExam(exam: (typeof sampleExams)[number]): StoredExam {
  return {
    id: exam.id,
    title: exam.title,
    subject: exam.subject,
    description: exam.description,
    instructions: exam.instructions,
    duration: exam.duration,
    totalMarks: exam.totalMarks,
    passingMarks: exam.passingMarks,
    questions: exam.questions.map((question) => ({
      id: question.id,
      text: question.text,
      options: [...question.options],
      correctAnswer: question.correctAnswer,
      marks: question.marks,
    })),
    status: exam.status,
    startDate: exam.startDate,
    endDate: exam.endDate,
    createdBy: exam.createdBy,
    isCustom: exam.isCustom,
  }
}

const BUILT_IN_EXAMS = sampleExams.map(toStoredExam)

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
  try {
    await fs.access(DATA_FILE)
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(EMPTY_STORE, null, 2), "utf8")
  }
}

async function readStore(): Promise<StoreData> {
  await ensureStore()
  const raw = await fs.readFile(DATA_FILE, "utf8")
  try {
    const parsed = JSON.parse(raw) as Partial<StoreData>
    const customExams = Array.isArray(parsed.customExams) ? parsed.customExams : []
    const deletedExamIds = Array.isArray(parsed.deletedExamIds)
      ? Array.from(new Set(parsed.deletedExamIds.filter((id): id is string => typeof id === "string" && id.length > 0)))
      : []
    const customStudents = Array.isArray(parsed.customStudents) ? parsed.customStudents : []
    const deletedStudentIds = Array.isArray(parsed.deletedStudentIds)
      ? Array.from(
          new Set(
            parsed.deletedStudentIds.filter(
              (studentId): studentId is number =>
                typeof studentId === "number" &&
                Number.isFinite(studentId) &&
                studentId > 0 &&
                studentId <= BUILT_IN_STUDENT_COUNT
            )
          )
        )
      : []
    const validExamIds = new Set([
      ...BUILT_IN_EXAMS.map((exam) => exam.id),
      ...customExams.map((exam) => exam.id),
      ...(Array.isArray(parsed.submissions) ? parsed.submissions.map((submission) => submission.examId) : []),
    ])
    const submissions = Array.isArray(parsed.submissions)
      ? parsed.submissions.filter((submission) => validExamIds.has(submission.examId))
      : []
    const violations = Array.isArray(parsed.violations)
      ? parsed.violations.filter((violation) => validExamIds.has(violation.examId))
      : []

    const sanitized: StoreData = {
      customExams,
      deletedExamIds,
      customStudents,
      deletedStudentIds,
      submissions,
      violations,
    }

    if (
      customExams.length !== parsed.customExams?.length ||
      deletedExamIds.length !== parsed.deletedExamIds?.length ||
      customStudents.length !== parsed.customStudents?.length ||
      deletedStudentIds.length !== parsed.deletedStudentIds?.length ||
      submissions.length !== parsed.submissions?.length ||
      violations.length !== parsed.violations?.length
    ) {
      await writeStore(sanitized)
    }

    return sanitized
  } catch {
    return { ...EMPTY_STORE }
  }
}

async function writeStore(store: StoreData): Promise<void> {
  await ensureStore()
  await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), "utf8")
}

export function toFrontendExam(exam: StoredExam) {
  return {
    id: exam.id,
    title: exam.title,
    subject: exam.subject,
    description: exam.description,
    instructions: exam.instructions,
    duration: exam.duration,
    totalMarks: exam.totalMarks,
    passingMarks: exam.passingMarks,
    startDate: exam.startDate,
    endDate: exam.endDate,
    status: exam.status,
    createdBy: exam.createdBy,
    isCustom: exam.isCustom,
    requiresProctoring: true,
    questions: exam.questions.map((q) => ({
      id: q.id,
      question: q.text,
      options: q.options,
      correctOption: q.options[q.correctAnswer] ?? q.options[0] ?? "",
      marks: q.marks,
    })),
  }
}

export async function getAllExamsFromStore() {
  const store = await readStore()
  const exams = new Map(BUILT_IN_EXAMS.map((exam) => [exam.id, exam]))
  for (const exam of store.customExams) exams.set(exam.id, exam)
  return [...exams.values()].filter((exam) => !store.deletedExamIds.includes(exam.id))
}

export async function getCustomExamsFromStore() {
  const store = await readStore()
  return store.customExams
}

export async function getExamByIdFromStore(id: string) {
  const all = await getAllExamsFromStore()
  return all.find((e) => e.id === id)
}

export function validateExamPayload(exam: StoredExam): string | null {
    if (!exam || typeof exam.id !== "string" || !exam.id.trim()) return "Exam id is required"
    if (typeof exam.title !== "string" || !exam.title.trim()) return "Exam title is required"
    if (typeof exam.subject !== "string" || !exam.subject.trim()) return "Subject is required"
    if (typeof exam.description !== "string") return "Description is required"
    if (exam.instructions !== undefined && typeof exam.instructions !== "string") return "Instructions must be text"
    if (!Number.isInteger(exam.duration) || exam.duration < 1 || exam.duration > 1440) {
      return "Duration must be between 1 and 1440 minutes"
    }
    if (exam.status !== "active" && exam.status !== "upcoming" && exam.status !== "completed") {
      return "Invalid exam status"
    }
    const start = Date.parse(exam.startDate)
    const end = Date.parse(exam.endDate)
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return "End date and time must be after the start date and time"
    }
    if (!Array.isArray(exam.questions) || exam.questions.length === 0) return "At least one question is required"
    for (const [index, question] of exam.questions.entries()) {
      if (!question || typeof question.id !== "string" || !question.id.trim()) return `Question ${index + 1} is invalid`
      if (!question.text.trim()) return `Question ${index + 1} must have text`
      if (!Array.isArray(question.options) || question.options.length < 2 || question.options.some((option) => !option.trim())) {
        return `Question ${index + 1} must have at least two filled options`
      }
      if (!Number.isInteger(question.correctAnswer) || question.correctAnswer < 0 || question.correctAnswer >= question.options.length) {
        return `Question ${index + 1} has an invalid correct answer`
      }
      if (!Number.isInteger(question.marks) || question.marks < 1 || question.marks > 100) {
        return `Question ${index + 1} marks must be between 1 and 100`
      }
    }
    const totalMarks = exam.questions.reduce((sum, question) => sum + question.marks, 0)
    if (!Number.isInteger(exam.totalMarks) || exam.totalMarks !== totalMarks) return "Total marks must match question marks"
    if (!Number.isInteger(exam.passingMarks) || exam.passingMarks < 0 || exam.passingMarks > totalMarks) {
      return "Passing marks must be between 0 and total marks"
    }
    return null
}

export async function createExamInStore(exam: StoredExam) {
  const store = await readStore()
  if (BUILT_IN_EXAMS.some((entry) => entry.id === exam.id) || store.customExams.some((entry) => entry.id === exam.id)) {
    throw new Error(`Exam with id "${exam.id}" already exists`)
  }

  store.customExams.push(exam)
  await writeStore(store)
  return exam
}

export async function updateCustomExamInStore(id: string, exam: StoredExam) {
  const store = await readStore()
  const existingIndex = store.customExams.findIndex((entry) => entry.id === id)
  if (existingIndex < 0 && !BUILT_IN_EXAMS.some((entry) => entry.id === id)) return null

  if (existingIndex >= 0) {
    store.customExams[existingIndex] = exam
  } else {
    store.customExams.push({ ...exam, isCustom: true })
  }
  store.deletedExamIds = store.deletedExamIds.filter((examId) => examId !== id)
  await writeStore(store)
  return exam
}

export async function deleteCustomExamFromStore(id: string) {
  const store = await readStore()
  const exists = BUILT_IN_EXAMS.some((exam) => exam.id === id) || store.customExams.some((exam) => exam.id === id)
  if (!exists) return false
  store.customExams = store.customExams.filter((e) => e.id !== id)
  if (!store.deletedExamIds.includes(id)) store.deletedExamIds.push(id)
  await writeStore(store)
  return true
}

export async function saveSubmissionInStore(submission: StoredSubmission) {
  const store = await readStore()
  const existingIndex = store.submissions.findIndex(
    (s) => s.studentId === submission.studentId && s.examId === submission.examId
  )

  if (existingIndex >= 0) {
    store.submissions[existingIndex] = submission
  } else {
    store.submissions.push(submission)
  }

  await writeStore(store)
  return submission
}

export async function getStudentSubmissionFromStore(studentId: number, examId: string) {
  const store = await readStore()
  return store.submissions.find((s) => s.studentId === studentId && s.examId === examId) ?? null
}

export async function getStudentSubmissionsFromStore(studentId: number) {
  const store = await readStore()
  return store.submissions.filter((s) => s.studentId === studentId)
}

export async function getAllSubmissionsFromStore() {
  const store = await readStore()
  return store.submissions
}

export async function getSubmissionsByExamFromStore(examId: string) {
  const store = await readStore()
  return store.submissions.filter((s) => s.examId === examId)
}

export async function saveViolationInStore(violation: StoredViolation) {
  const store = await readStore()
  store.violations.push(violation)
  await writeStore(store)
  return violation
}

export async function getViolationsByExamFromStore(examId: string) {
  const store = await readStore()
  return store.violations.filter((v) => v.examId === examId)
}

function getManagedStudentFromStore(store: StoreData, studentId: number): Student | StoredStudent | null {
  const customStudent = store.customStudents.find((student) => student.id === studentId)
  if (customStudent) return customStudent
  if (studentId < 1 || studentId > BUILT_IN_STUDENT_COUNT) return null
  if (store.deletedStudentIds.includes(studentId)) return null
  return getStudent(studentId)
}

function getManagedStudentOverrides(store: StoreData) {
  return new Map(store.customStudents.map((student) => [student.id, student]))
}

function matchesStudentFilters(student: Student | StoredStudent, search?: string, department?: string) {
  if (department && student.department !== department) return false
  if (!search) return true

  const searchLower = search.toLowerCase()
  return (
    student.name.toLowerCase().includes(searchLower) ||
    student.email.toLowerCase().includes(searchLower) ||
    student.enrollmentNumber.toLowerCase().includes(searchLower)
  )
}

function compareStudents(left: Student | StoredStudent, right: Student | StoredStudent) {
  return left.id - right.id
}

function buildAvatarSeed(name: string, studentId: number) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
  const colors = ["0369a1", "0e7490", "0d9488", "059669", "ca8a04", "dc2626", "9333ea", "c026d3"]
  const color = colors[studentId % colors.length]
  return `https://api.dicebear.com/7.x/initials/svg?seed=${initials || `S${studentId}`}&backgroundColor=${color}`
}

function toStoredStudent(
  input: Omit<StoredStudent, "id" | "role" | "avatar" | "joinDate"> & { id: number; avatar?: string; joinDate?: string }
): StoredStudent {
  return {
    id: input.id,
    name: input.name,
    email: input.email,
    password: input.password,
    enrollmentNumber: input.enrollmentNumber,
    department: input.department,
    semester: input.semester,
    role: "student",
    avatar: input.avatar || buildAvatarSeed(input.name, input.id),
    joinDate: input.joinDate || new Date().toISOString().split("T")[0],
    status: input.status,
  }
}

function getFilteredStudentsFromStore(
  store: StoreData,
  search?: string,
  department?: string
): Array<Student | StoredStudent> {
  const managedStudentOverrides = getManagedStudentOverrides(store)
  const filteredCustomStudents = store.customStudents
    .filter((student) => matchesStudentFilters(student, search, department))
    .sort(compareStudents)

  const filteredGeneratedStudents: Student[] = []
  for (let id = 1; id <= BUILT_IN_STUDENT_COUNT; id += 1) {
    if (store.deletedStudentIds.includes(id)) continue
    if (managedStudentOverrides.has(id)) continue
    const student = getStudent(id)
    if (matchesStudentFilters(student, search, department)) {
      filteredGeneratedStudents.push(student)
    }
  }

  return [...filteredGeneratedStudents, ...filteredCustomStudents].sort(compareStudents)
}

function getStudentCountsByDepartment(store: StoreData) {
  const counts: Record<string, number> = {}
  for (const department of getDepartments()) {
    counts[department] = 0
  }

  for (const student of getFilteredStudentsFromStore(store)) {
    counts[student.department] = (counts[student.department] || 0) + 1
  }

  return counts
}

function getTotalStudentCountFromStore(store: StoreData) {
  const createdStudentCount = store.customStudents.filter((student) => student.id > BUILT_IN_STUDENT_COUNT).length
  return BUILT_IN_STUDENT_COUNT - store.deletedStudentIds.length + createdStudentCount
}

function getNextCustomStudentId(store: StoreData) {
  const maxCustomStudentId = store.customStudents.reduce(
    (maxId, student) => Math.max(maxId, student.id),
    BUILT_IN_STUDENT_COUNT
  )
  return maxCustomStudentId + 1
}

function validateManagedStudentUniqueness(
  store: StoreData,
  student: { id?: number; email: string; enrollmentNumber: string },
  excludedStudentId?: number
) {
  const normalizedEmail = student.email.trim().toLowerCase()
  const normalizedEnrollment = student.enrollmentNumber.trim().toLowerCase()

  for (const existingStudent of getFilteredStudentsFromStore(store)) {
    if (existingStudent.id === excludedStudentId) continue
    if (student.id && existingStudent.id === student.id) {
      throw new Error(`Student with id "${student.id}" already exists`)
    }
    if (existingStudent.email.trim().toLowerCase() === normalizedEmail) {
      throw new Error(`Student with email "${student.email}" already exists`)
    }
    if (existingStudent.enrollmentNumber.trim().toLowerCase() === normalizedEnrollment) {
      throw new Error(`Student with enrollment "${student.enrollmentNumber}" already exists`)
    }
  }
}

export async function createStudentInStore(
  payload: Omit<StoredStudent, "id" | "role" | "avatar" | "joinDate"> & { avatar?: string; joinDate?: string }
) {
  const store = await readStore()
  const studentId = getNextCustomStudentId(store)
  validateManagedStudentUniqueness(store, {
    id: studentId,
    email: payload.email,
    enrollmentNumber: payload.enrollmentNumber,
  })

  const createdStudent = toStoredStudent({
    ...payload,
    id: studentId,
  })

  store.customStudents.push(createdStudent)
  await writeStore(store)
  return createdStudent
}

export async function updateStudentInStore(
  studentId: number,
  payload: Omit<StoredStudent, "id" | "role" | "avatar" | "joinDate"> & { avatar?: string; joinDate?: string }
) {
  const store = await readStore()
  const existingStudent = getManagedStudentFromStore(store, studentId)
  if (!existingStudent) return null

  validateManagedStudentUniqueness(
    store,
    {
      id: studentId,
      email: payload.email,
      enrollmentNumber: payload.enrollmentNumber,
    },
    studentId
  )

  const updatedStudent = toStoredStudent({
    ...payload,
    id: studentId,
    avatar: payload.avatar || existingStudent.avatar,
    joinDate: payload.joinDate || existingStudent.joinDate,
  })

  const existingIndex = store.customStudents.findIndex((student) => student.id === studentId)
  if (existingIndex >= 0) {
    store.customStudents[existingIndex] = updatedStudent
  } else {
    store.customStudents.push(updatedStudent)
  }

  store.deletedStudentIds = store.deletedStudentIds.filter((id) => id !== studentId)
  await writeStore(store)
  return updatedStudent
}

export async function deleteStudentFromStore(studentId: number) {
  const store = await readStore()
  const customStudentIndex = store.customStudents.findIndex((student) => student.id === studentId)

  if (customStudentIndex >= 0) {
    store.customStudents.splice(customStudentIndex, 1)
  } else if (studentId >= 1 && studentId <= BUILT_IN_STUDENT_COUNT) {
    if (store.deletedStudentIds.includes(studentId)) return false
    store.deletedStudentIds.push(studentId)
  } else {
    return false
  }

  store.submissions = store.submissions.filter((submission) => submission.studentId !== studentId)
  store.violations = store.violations.filter((violation) => violation.studentId !== studentId)
  await writeStore(store)
  return true
}

export function loginAdmin(email: string, password: string) {
  const admin = authenticateAdmin(email, password)
  if (!admin) return null
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    avatar: admin.avatar,
    role: "admin" as const,
  }
}

export async function loginStudent(email: string, password: string) {
  const store = await readStore()
  const customStudent = store.customStudents.find(
    (student) => student.email.toLowerCase() === email.toLowerCase() && student.password === password
  )
  if (customStudent) {
    return customStudent.status === "active" ? sanitizeStudent(customStudent) : null
  }

  const student = authenticateStudent(email, password)
  if (!student || store.deletedStudentIds.includes(student.id)) return null
  if (store.customStudents.some((managedStudent) => managedStudent.id === student.id)) return null
  if (student.status !== "active") return null
  return sanitizeStudent(student)
}

export function sanitizeStudent(student: Student | StoredStudent) {
  return {
    id: String(student.id),
    studentId: student.id,
    name: student.name,
    email: student.email,
    enrollmentNumber: student.enrollmentNumber,
    department: student.department,
    semester: student.semester,
    avatar: student.avatar,
    joinDate: student.joinDate,
    status: student.status,
    password: student.password,
    isCustom: student.id > BUILT_IN_STUDENT_COUNT,
    role: "student" as const,
  }
}

export async function getStudentsPayload(page: number, pageSize: number, search?: string, department?: string) {
  const store = await readStore()
  const filteredStudents = getFilteredStudentsFromStore(store, search, department)
  const start = (page - 1) * pageSize
  const students = filteredStudents.slice(start, start + pageSize)

  return {
    students: students.map(sanitizeStudent),
    total: filteredStudents.length,
    page,
    pageSize,
  }
}

export async function getStudentPayload(studentId: number) {
  const store = await readStore()
  const student = getManagedStudentFromStore(store, studentId)
  if (!student) throw new Error("Student not found")
  return sanitizeStudent(student)
}

function getSubmissionPercentage(exam: StoredExam, submission: StoredSubmission): number {
  return exam.totalMarks > 0 ? Math.round((submission.score / exam.totalMarks) * 100) : 0
}

function getSubmissionViolationCount(submission: StoredSubmission): number {
  return submission.proctoringEvents.filter((event) => event.severity !== "info").length
}

function buildExamStats(exams: StoredExam[], submissions: StoredSubmission[]) {
  return exams.map((exam) => {
    const examSubmissions = submissions.filter((submission) => submission.examId === exam.id)
    const percentages = examSubmissions.map((submission) => getSubmissionPercentage(exam, submission))
    const passCount = examSubmissions.filter((submission) => submission.score >= exam.passingMarks).length

    return {
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      totalSubmissions: examSubmissions.length,
      averageScore:
        percentages.length > 0
          ? Math.round(percentages.reduce((sum, percentage) => sum + percentage, 0) / percentages.length)
          : 0,
      passRate:
        examSubmissions.length > 0 ? Math.round((passCount / examSubmissions.length) * 100) : 0,
      highestScore: percentages.length > 0 ? Math.max(...percentages) : 0,
      lowestScore: percentages.length > 0 ? Math.min(...percentages) : 0,
    }
  })
}

function parseTimestamp(value: string | number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value !== "string") return 0
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function getRelativeTime(timestamp: number): string {
  if (!timestamp) return "just now"

  const diffMs = Math.max(0, Date.now() - timestamp)
  const diffMinutes = Math.floor(diffMs / (60 * 1000))

  if (diffMinutes < 1) return "just now"
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`

  return new Date(timestamp).toLocaleDateString("en-IN")
}

function getExamCreatedTimestamp(exam: StoredExam): number {
  const idMatch = exam.id.match(/(\d{10,})$/)
  if (idMatch) {
    const parsed = Number(idMatch[1])
    if (Number.isFinite(parsed)) return parsed
  }

  return parseTimestamp(exam.startDate)
}

function buildRecentActivity(
  exams: StoredExam[],
  submissions: StoredSubmission[],
  violations: StoredViolation[],
  count: number
) {
  const examTitles = new Map(exams.map((exam) => [exam.id, exam.title]))

  const activity = [
    ...exams.map((exam) => ({
      type: "exam_created",
      message: `New exam "${exam.title}" was scheduled`,
      timestamp: getExamCreatedTimestamp(exam),
    })),
    ...submissions.map((submission) => ({
      type: "submission",
      message: `Student ${submission.studentId} submitted ${examTitles.get(submission.examId) ?? "an exam"}`,
      timestamp: submission.submittedAt,
    })),
    ...violations.map((violation) => ({
      type: "violation",
      message: `Proctoring alert for student ${violation.studentId} during ${examTitles.get(violation.examId) ?? "an exam"}`,
      timestamp: parseTimestamp(violation.timestamp),
    })),
  ]

  return activity
    .sort((left, right) => right.timestamp - left.timestamp)
    .slice(0, count)
    .map((entry) => ({
      type: entry.type,
      message: entry.message,
      time: getRelativeTime(entry.timestamp),
    }))
}

export async function getDashboardPayload() {
  const store = await readStore()
  const allExams = await getAllExamsFromStore()
  const examStats = buildExamStats(allExams, store.submissions)

  return {
    totalStudents: getTotalStudentCountFromStore(store),
    studentsByDepartment: getStudentCountsByDepartment(store),
    examStats,
    recentActivity: buildRecentActivity(allExams, store.submissions, store.violations, 8),
  }
}

export async function getReportPayload() {
  const store = await readStore()
  const allExams = await getAllExamsFromStore()
  const examStats = buildExamStats(allExams, store.submissions)
  const examById = new Map(allExams.map((exam) => [exam.id, exam]))

  return {
    examStats,
    studentsByDepartment: getStudentCountsByDepartment(store),
    sampleSubmissions: store.submissions.map((submission) => {
      const exam = examById.get(submission.examId)
      return {
        studentId: submission.studentId,
        percentage: exam ? getSubmissionPercentage(exam, submission) : 0,
        violations: getSubmissionViolationCount(submission),
      }
    }),
    departments: getDepartments(),
  }
}

export function gradeSubmission(
  exam: StoredExam,
  answers: StoredSubmissionAnswer[]
): { score: number; totalMarks: number; percentage: number } {
  const byQuestionId = new Map(exam.questions.map((q) => [q.id, q]))
  let score = 0

  for (const answer of answers) {
    const question = byQuestionId.get(answer.questionId)
    if (!question || !answer.selectedOption) continue
    const correctOption = question.options[question.correctAnswer]
    if (answer.selectedOption === correctOption) {
      score += question.marks
    }
  }

  const totalMarks = exam.totalMarks
  const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0
  return { score, totalMarks, percentage }
}

export function normalizeProctoringEvents(input: unknown): StoredProctoringEvent[] {
  if (!Array.isArray(input)) return []
  return input
    .map((raw) => {
      if (!raw || typeof raw !== "object") return null
      const event = raw as Record<string, unknown>
      const type = typeof event.type === "string" ? event.type : "warning"
      const message = typeof event.message === "string" ? event.message : ""
      const timestamp =
        typeof event.timestamp === "number" && Number.isFinite(event.timestamp)
          ? event.timestamp
          : Date.now()
      const severity =
        event.severity === "critical" || event.severity === "warning" || event.severity === "info"
          ? event.severity
          : "info"

      return {
        type,
        message,
        timestamp,
        severity,
      }
    })
    .filter((event): event is StoredProctoringEvent => event !== null)
}
