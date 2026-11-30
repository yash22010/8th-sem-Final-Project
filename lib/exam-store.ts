"use client"

import type { Exam, ProctoringEvent, SubmissionAnswer, SubmissionResult } from "@/lib/types"

export interface ViolationLog {
  examId: string
  studentId: number
  type: string
  timestamp: string
  message: string
}

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }
  return (await response.json()) as T
}

export async function getAllExams(): Promise<Exam[]> {
  const response = await fetch("/api/exams", { cache: "no-store" })
  const data = await parseJson<{ exams: Exam[] }>(response)
  return data.exams
}

export async function getExamById(id: string): Promise<Exam | null> {
  const response = await fetch(`/api/exams/${id}`, { cache: "no-store" })
  if (response.status === 404) return null
  const data = await parseJson<{ exam: Exam }>(response)
  return data.exam
}

export async function getStudentSubmissions(studentId: string | number): Promise<SubmissionResult[]> {
  const numericId = Number(studentId)
  if (!Number.isFinite(numericId) || numericId <= 0) return []

  const response = await fetch(`/api/submissions/student/${numericId}`, { cache: "no-store" })
  const data = await parseJson<{ submissions: SubmissionResult[] }>(response)
  return data.submissions
}

export async function getStudentSubmission(studentId: string | number, examId: string): Promise<SubmissionResult | null> {
  const numericId = Number(studentId)
  if (!Number.isFinite(numericId) || numericId <= 0) return null

  const response = await fetch(`/api/submissions/student/${numericId}/${examId}`, { cache: "no-store" })
  const data = await parseJson<{ submission: SubmissionResult | null }>(response)
  return data.submission
}

export async function submitExam(
  studentId: string | number,
  examId: string,
  answers: SubmissionAnswer[],
  score: number,
  proctoringEvents: ProctoringEvent[]
): Promise<SubmissionResult> {
  const response = await fetch("/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: Number(studentId),
      examId,
      answers,
      score,
      proctoringEvents,
    }),
  })
  const data = await parseJson<{ submission: SubmissionResult }>(response)
  return data.submission
}

export async function logViolation(violation: ViolationLog): Promise<void> {
  await fetch("/api/proctoring/violations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(violation),
  })
}

export async function getViolationsForExam(examId: string): Promise<ViolationLog[]> {
  const response = await fetch(`/api/proctoring/violations/${examId}`, { cache: "no-store" })
  const data = await parseJson<{ violations: ViolationLog[] }>(response)
  return data.violations
}
