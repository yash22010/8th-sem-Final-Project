const fs = require("fs")
const path = require("path")
const vm = require("vm")
const Module = require("module")
const ts = require("typescript")

const ROOT = path.resolve(__dirname, "..")
const OUTPUT_DIR = path.join(ROOT, "database")
const OUTPUT_FILE = path.join(OUTPUT_DIR, "exam_portal_seed.sql")
const STUDENT_COUNT = 500
const STUDENT_SUBMISSION_COUNT = 80

const moduleCache = new Map()

function loadTsModule(filePath) {
  const resolved = resolveTsFile(filePath)
  if (moduleCache.has(resolved)) {
    return moduleCache.get(resolved).exports
  }

  const source = fs.readFileSync(resolved, "utf8")
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: resolved,
  }).outputText

  const mod = { exports: {} }
  moduleCache.set(resolved, mod)

  const dirname = path.dirname(resolved)
  const wrapped = Module.wrap(transpiled)
  const script = new vm.Script(wrapped, { filename: resolved })
  const compiledWrapper = script.runInThisContext()

  function localRequire(specifier) {
    if (specifier.startsWith(".")) {
      return loadTsModule(path.resolve(dirname, specifier))
    }

    return require(specifier)
  }

  compiledWrapper(mod.exports, localRequire, mod, resolved, dirname)
  return mod.exports
}

function resolveTsFile(filePath) {
  const candidates = [filePath, `${filePath}.ts`, path.join(filePath, "index.ts")]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate
    }
  }

  throw new Error(`Unable to resolve module: ${filePath}`)
}

function sqlString(value) {
  if (value === null || value === undefined) return "NULL"
  return `'${String(value).replace(/'/g, "''")}'`
}

function sqlNumber(value) {
  return Number.isFinite(value) ? String(value) : "NULL"
}

function sqlBoolean(value) {
  return value ? "1" : "0"
}

function toIsoTimestamp(value) {
  return new Date(value).toISOString()
}

function createEventTemplates() {
  return [
    {
      type: "tab_switch",
      severity: "warning",
      source: "browser",
      message: "Candidate switched browser tabs during the exam.",
      confidence: 0.72,
      cheating: 0.34,
    },
    {
      type: "multiple_faces",
      severity: "critical",
      source: "ai-service",
      message: "Multiple faces were detected in the camera frame.",
      confidence: 0.93,
      cheating: 0.81,
    },
    {
      type: "look_away",
      severity: "warning",
      source: "ai-service",
      message: "Sustained look-away behavior was detected.",
      confidence: 0.76,
      cheating: 0.41,
    },
    {
      type: "phone_detected",
      severity: "critical",
      source: "ai-service",
      message: "A mobile phone-like object was detected near the candidate.",
      confidence: 0.95,
      cheating: 0.89,
    },
    {
      type: "microphone_disabled",
      severity: "warning",
      source: "browser",
      message: "Microphone input became unavailable during monitoring.",
      confidence: 0.68,
      cheating: 0.29,
    },
  ]
}

function buildPortalEvent(submission, eventIndex) {
  const templates = createEventTemplates()
  const template = templates[(submission.studentId + eventIndex) % templates.length]
  const submittedAt = new Date(submission.submittedAt).getTime()
  const timestamp = submittedAt - (eventIndex + 1) * 180000

  return {
    submissionId: submission.id,
    examId: submission.examId,
    studentId: submission.studentId,
    eventType: template.type,
    severity: template.severity,
    source: template.source,
    message: template.message,
    eventTime: toIsoTimestamp(timestamp),
    sessionId: `sess-${submission.examId}-${submission.studentId}`,
    confidenceScore: template.confidence,
    cheatingScore: template.cheating,
  }
}

function buildSql() {
  const { admins } = loadTsModule(path.join(ROOT, "lib", "data", "admins"))
  const { getDepartments, getStudent } = loadTsModule(path.join(ROOT, "lib", "data", "students"))
  const { sampleExams } = loadTsModule(path.join(ROOT, "lib", "data", "exams"))
  const { getStudentSubmissions } = loadTsModule(path.join(ROOT, "lib", "data", "submissions"))

  const departments = getDepartments()
  const students = Array.from({ length: STUDENT_COUNT }, (_, index) => getStudent(index + 1))
  const adminIdByName = new Map(admins.map((admin) => [admin.name, admin.id]))
  const submissions = []

  for (let studentId = 1; studentId <= STUDENT_SUBMISSION_COUNT; studentId += 1) {
    submissions.push(...getStudentSubmissions(studentId))
  }

  const portalEvents = []
  const aiViolations = []

  for (const submission of submissions) {
    const violationCount = Math.max(0, submission.violations || 0)
    for (let eventIndex = 0; eventIndex < violationCount; eventIndex += 1) {
      const event = buildPortalEvent(submission, eventIndex)
      portalEvents.push(event)
      aiViolations.push(event)
    }
  }

  const lines = []

  lines.push("-- AI Proctored Exam Portal")
  lines.push("-- Generated from project seed sources in lib/data/*.ts")
  lines.push(`-- Generated at ${new Date().toISOString()}`)
  lines.push("")
  lines.push("PRAGMA foreign_keys = ON;")
  lines.push("")
  lines.push("DROP TABLE IF EXISTS ai_proctoring_violations;")
  lines.push("DROP TABLE IF EXISTS proctoring_events;")
  lines.push("DROP TABLE IF EXISTS submission_answers;")
  lines.push("DROP TABLE IF EXISTS submissions;")
  lines.push("DROP TABLE IF EXISTS question_options;")
  lines.push("DROP TABLE IF EXISTS questions;")
  lines.push("DROP TABLE IF EXISTS exams;")
  lines.push("DROP TABLE IF EXISTS students;")
  lines.push("DROP TABLE IF EXISTS admins;")
  lines.push("DROP TABLE IF EXISTS departments;")
  lines.push("")
  lines.push("CREATE TABLE departments (")
  lines.push("  id INTEGER PRIMARY KEY,")
  lines.push("  name TEXT NOT NULL UNIQUE")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE admins (")
  lines.push("  id TEXT PRIMARY KEY,")
  lines.push("  name TEXT NOT NULL,")
  lines.push("  email TEXT NOT NULL UNIQUE,")
  lines.push("  password TEXT NOT NULL,")
  lines.push("  role TEXT NOT NULL CHECK (role IN ('admin')),")
  lines.push("  avatar_url TEXT NOT NULL")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE students (")
  lines.push("  id INTEGER PRIMARY KEY,")
  lines.push("  department_id INTEGER NOT NULL,")
  lines.push("  name TEXT NOT NULL,")
  lines.push("  email TEXT NOT NULL UNIQUE,")
  lines.push("  password TEXT NOT NULL,")
  lines.push("  enrollment_number TEXT NOT NULL UNIQUE,")
  lines.push("  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),")
  lines.push("  role TEXT NOT NULL CHECK (role IN ('student')),")
  lines.push("  avatar_url TEXT NOT NULL,")
  lines.push("  join_date TEXT NOT NULL,")
  lines.push("  status TEXT NOT NULL CHECK (status IN ('active', 'inactive')),")
  lines.push("  FOREIGN KEY (department_id) REFERENCES departments(id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE exams (")
  lines.push("  id TEXT PRIMARY KEY,")
  lines.push("  created_by_admin_id TEXT NOT NULL,")
  lines.push("  title TEXT NOT NULL,")
  lines.push("  subject TEXT NOT NULL,")
  lines.push("  description TEXT NOT NULL,")
  lines.push("  duration_minutes INTEGER NOT NULL,")
  lines.push("  total_marks INTEGER NOT NULL,")
  lines.push("  passing_marks INTEGER NOT NULL,")
  lines.push("  start_date TEXT NOT NULL,")
  lines.push("  end_date TEXT NOT NULL,")
  lines.push("  status TEXT NOT NULL CHECK (status IN ('active', 'upcoming', 'completed')),")
  lines.push("  is_custom INTEGER NOT NULL DEFAULT 0,")
  lines.push("  requires_proctoring INTEGER NOT NULL DEFAULT 1,")
  lines.push("  FOREIGN KEY (created_by_admin_id) REFERENCES admins(id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE questions (")
  lines.push("  id TEXT PRIMARY KEY,")
  lines.push("  exam_id TEXT NOT NULL,")
  lines.push("  question_order INTEGER NOT NULL,")
  lines.push("  question_text TEXT NOT NULL,")
  lines.push("  marks INTEGER NOT NULL,")
  lines.push("  correct_option_index INTEGER NOT NULL,")
  lines.push("  FOREIGN KEY (exam_id) REFERENCES exams(id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE question_options (")
  lines.push("  id INTEGER PRIMARY KEY AUTOINCREMENT,")
  lines.push("  question_id TEXT NOT NULL,")
  lines.push("  option_index INTEGER NOT NULL,")
  lines.push("  option_text TEXT NOT NULL,")
  lines.push("  FOREIGN KEY (question_id) REFERENCES questions(id),")
  lines.push("  UNIQUE (question_id, option_index)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE submissions (")
  lines.push("  id TEXT PRIMARY KEY,")
  lines.push("  exam_id TEXT NOT NULL,")
  lines.push("  student_id INTEGER NOT NULL,")
  lines.push("  score INTEGER NOT NULL,")
  lines.push("  total_marks INTEGER NOT NULL,")
  lines.push("  percentage INTEGER NOT NULL,")
  lines.push("  passed INTEGER NOT NULL,")
  lines.push("  time_taken_minutes INTEGER NOT NULL,")
  lines.push("  submitted_at TEXT NOT NULL,")
  lines.push("  FOREIGN KEY (exam_id) REFERENCES exams(id),")
  lines.push("  FOREIGN KEY (student_id) REFERENCES students(id),")
  lines.push("  UNIQUE (exam_id, student_id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE submission_answers (")
  lines.push("  id INTEGER PRIMARY KEY AUTOINCREMENT,")
  lines.push("  submission_id TEXT NOT NULL,")
  lines.push("  question_id TEXT NOT NULL,")
  lines.push("  selected_option_index INTEGER NOT NULL,")
  lines.push("  time_spent_seconds INTEGER NOT NULL,")
  lines.push("  FOREIGN KEY (submission_id) REFERENCES submissions(id),")
  lines.push("  FOREIGN KEY (question_id) REFERENCES questions(id),")
  lines.push("  UNIQUE (submission_id, question_id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE proctoring_events (")
  lines.push("  id INTEGER PRIMARY KEY AUTOINCREMENT,")
  lines.push("  submission_id TEXT NOT NULL,")
  lines.push("  exam_id TEXT NOT NULL,")
  lines.push("  student_id INTEGER NOT NULL,")
  lines.push("  event_type TEXT NOT NULL,")
  lines.push("  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),")
  lines.push("  source TEXT NOT NULL CHECK (source IN ('browser', 'ai-service')),")
  lines.push("  message TEXT NOT NULL,")
  lines.push("  event_time TEXT NOT NULL,")
  lines.push("  FOREIGN KEY (submission_id) REFERENCES submissions(id),")
  lines.push("  FOREIGN KEY (exam_id) REFERENCES exams(id),")
  lines.push("  FOREIGN KEY (student_id) REFERENCES students(id)")
  lines.push(");")
  lines.push("")
  lines.push("CREATE TABLE ai_proctoring_violations (")
  lines.push("  id INTEGER PRIMARY KEY AUTOINCREMENT,")
  lines.push("  session_id TEXT NOT NULL,")
  lines.push("  student_id INTEGER NOT NULL,")
  lines.push("  exam_id TEXT NOT NULL,")
  lines.push("  violation_type TEXT NOT NULL,")
  lines.push("  confidence_score REAL NOT NULL,")
  lines.push("  cheating_score REAL NOT NULL,")
  lines.push("  message TEXT NOT NULL,")
  lines.push("  timestamp TEXT NOT NULL,")
  lines.push("  FOREIGN KEY (student_id) REFERENCES students(id),")
  lines.push("  FOREIGN KEY (exam_id) REFERENCES exams(id)")
  lines.push(");")
  lines.push("")

  lines.push("INSERT INTO departments (id, name) VALUES")
  lines.push(
    departments
      .map((department, index) => `  (${index + 1}, ${sqlString(department)})`)
      .join(",\n") + ";"
  )
  lines.push("")

  lines.push("INSERT INTO admins (id, name, email, password, role, avatar_url) VALUES")
  lines.push(
    admins
      .map(
        (admin) =>
          `  (${sqlString(admin.id)}, ${sqlString(admin.name)}, ${sqlString(admin.email)}, ${sqlString("")}, ${sqlString(admin.role)}, ${sqlString(admin.avatar)})`
      )
      .join(",\n") + ";"
  )
  lines.push("")

  const departmentIdByName = new Map(departments.map((department, index) => [department, index + 1]))
  lines.push("INSERT INTO students (id, department_id, name, email, password, enrollment_number, semester, role, avatar_url, join_date, status) VALUES")
  lines.push(
    students
      .map(
        (student) =>
          `  (${sqlNumber(student.id)}, ${sqlNumber(departmentIdByName.get(student.department))}, ${sqlString(student.name)}, ${sqlString(student.email)}, ${sqlString(student.password)}, ${sqlString(student.enrollmentNumber)}, ${sqlNumber(student.semester)}, ${sqlString(student.role)}, ${sqlString(student.avatar)}, ${sqlString(student.joinDate)}, ${sqlString(student.status)})`
      )
      .join(",\n") + ";"
  )
  lines.push("")

  lines.push("INSERT INTO exams (id, created_by_admin_id, title, subject, description, duration_minutes, total_marks, passing_marks, start_date, end_date, status, is_custom, requires_proctoring) VALUES")
  lines.push(
    sampleExams
      .map((exam) => {
        const adminId = adminIdByName.get(exam.createdBy)
        if (!adminId) {
          throw new Error(`No admin found for exam creator: ${exam.createdBy}`)
        }
        return `  (${sqlString(exam.id)}, ${sqlString(adminId)}, ${sqlString(exam.title)}, ${sqlString(exam.subject)}, ${sqlString(exam.description)}, ${sqlNumber(exam.duration)}, ${sqlNumber(exam.totalMarks)}, ${sqlNumber(exam.passingMarks)}, ${sqlString(exam.startDate)}, ${sqlString(exam.endDate)}, ${sqlString(exam.status)}, ${sqlBoolean(Boolean(exam.isCustom))}, 1)`
      })
      .join(",\n") + ";"
  )
  lines.push("")

  const questions = []
  const questionOptions = []

  for (const exam of sampleExams) {
    exam.questions.forEach((question, index) => {
      questions.push(
        `  (${sqlString(question.id)}, ${sqlString(exam.id)}, ${sqlNumber(index + 1)}, ${sqlString(question.text)}, ${sqlNumber(question.marks)}, ${sqlNumber(question.correctAnswer)})`
      )

      question.options.forEach((option, optionIndex) => {
        questionOptions.push(
          `  (${sqlString(question.id)}, ${sqlNumber(optionIndex)}, ${sqlString(option)})`
        )
      })
    })
  }

  lines.push("INSERT INTO questions (id, exam_id, question_order, question_text, marks, correct_option_index) VALUES")
  lines.push(questions.join(",\n") + ";")
  lines.push("")

  lines.push("INSERT INTO question_options (question_id, option_index, option_text) VALUES")
  lines.push(questionOptions.join(",\n") + ";")
  lines.push("")

  lines.push("INSERT INTO submissions (id, exam_id, student_id, score, total_marks, percentage, passed, time_taken_minutes, submitted_at) VALUES")
  lines.push(
    submissions
      .map(
        (submission) =>
          `  (${sqlString(submission.id)}, ${sqlString(submission.examId)}, ${sqlNumber(submission.studentId)}, ${sqlNumber(submission.score)}, ${sqlNumber(submission.totalMarks)}, ${sqlNumber(submission.percentage)}, ${sqlBoolean(submission.passed)}, ${sqlNumber(submission.timeTaken)}, ${sqlString(submission.submittedAt)})`
      )
      .join(",\n") + ";"
  )
  lines.push("")

  const answerRows = []
  for (const submission of submissions) {
    const exam = sampleExams.find((entry) => entry.id === submission.examId)
    if (!exam) continue

    const answeredQuestionIds = Object.keys(submission.answers).sort((left, right) => left.localeCompare(right))
    for (const questionId of answeredQuestionIds) {
      const selectedOptionIndex = submission.answers[questionId]
      const timeSpentSeconds = Math.max(30, Math.floor((submission.timeTaken * 60) / Math.max(answeredQuestionIds.length, 1)))
      answerRows.push(
        `  (${sqlString(submission.id)}, ${sqlString(questionId)}, ${sqlNumber(selectedOptionIndex)}, ${sqlNumber(timeSpentSeconds)})`
      )
    }
  }

  lines.push("INSERT INTO submission_answers (submission_id, question_id, selected_option_index, time_spent_seconds) VALUES")
  lines.push(answerRows.join(",\n") + ";")
  lines.push("")

  lines.push("INSERT INTO proctoring_events (submission_id, exam_id, student_id, event_type, severity, source, message, event_time) VALUES")
  lines.push(
    portalEvents
      .map(
        (event) =>
          `  (${sqlString(event.submissionId)}, ${sqlString(event.examId)}, ${sqlNumber(event.studentId)}, ${sqlString(event.eventType)}, ${sqlString(event.severity)}, ${sqlString(event.source)}, ${sqlString(event.message)}, ${sqlString(event.eventTime)})`
      )
      .join(",\n") + ";"
  )
  lines.push("")

  lines.push("INSERT INTO ai_proctoring_violations (session_id, student_id, exam_id, violation_type, confidence_score, cheating_score, message, timestamp) VALUES")
  lines.push(
    aiViolations
      .map(
        (event) =>
          `  (${sqlString(event.sessionId)}, ${sqlNumber(event.studentId)}, ${sqlString(event.examId)}, ${sqlString(event.eventType)}, ${sqlNumber(event.confidenceScore)}, ${sqlNumber(event.cheatingScore)}, ${sqlString(event.message)}, ${sqlString(event.eventTime)})`
      )
      .join(",\n") + ";"
  )
  lines.push("")

  lines.push("-- Summary")
  lines.push(`-- Departments: ${departments.length}`)
  lines.push(`-- Admins: ${admins.length}`)
  lines.push(`-- Students: ${students.length}`)
  lines.push(`-- Exams: ${sampleExams.length}`)
  lines.push(`-- Questions: ${questions.length}`)
  lines.push(`-- Question options: ${questionOptions.length}`)
  lines.push(`-- Submissions: ${submissions.length}`)
  lines.push(`-- Submission answers: ${answerRows.length}`)
  lines.push(`-- Proctoring events: ${portalEvents.length}`)
  lines.push(`-- AI violations: ${aiViolations.length}`)
  lines.push("")

  return lines.join("\n")
}

function main() {
  const sql = buildSql()
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  fs.writeFileSync(OUTPUT_FILE, sql, "utf8")
  console.log(`Wrote ${OUTPUT_FILE}`)
}

main()
