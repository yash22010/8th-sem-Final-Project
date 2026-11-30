"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth"
import type { StoredExam } from "@/lib/server/types"
import type { Exam } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { PlusCircle, Trash2, GripVertical, Save } from "lucide-react"
import { toast } from "sonner"

const SUBJECTS = [
  "Mathematics", "Physics", "Chemistry", "Computer Science", "English",
  "Electronics", "Environmental Science", "Biology", "History", "Economics",
]

type DraftQuestion = {
  id: string
  text: string
  options: string[]
  correctAnswer: number
  marks: number
}

function toDateTimeLocal(value: string): string {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function CreateExamPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()
  const editId = searchParams.get("edit")

  const [title, setTitle] = useState("")
  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [instructions, setInstructions] = useState("")
  const [duration, setDuration] = useState(60)
  const [passingPercentage, setPassingPercentage] = useState(40)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [status, setStatus] = useState<StoredExam["status"]>("active")
  const [loadingExam, setLoadingExam] = useState(false)
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    { id: "question-1", text: "", options: ["", "", "", ""], correctAnswer: 0, marks: 2 },
  ])

  useEffect(() => {
    if (!editId) return

    const loadExam = async () => {
      setLoadingExam(true)
      const response = await fetch(`/api/exams/${editId}`, { cache: "no-store" })
      if (!response.ok) {
        toast.error("Unable to load exam for editing")
        router.push("/admin/exams")
        return
      }

      const data = (await response.json()) as { exam: Exam }
      const loadedExam = data.exam

      setTitle(loadedExam.title)
      setSubject(loadedExam.subject)
      setDescription(loadedExam.description)
      setInstructions(loadedExam.instructions || "")
      setDuration(loadedExam.duration)
      setStartDate(toDateTimeLocal(loadedExam.startDate))
      setEndDate(toDateTimeLocal(loadedExam.endDate))
      setStatus(loadedExam.status)
      setQuestions(
        loadedExam.questions.map((question) => ({
          id: question.id,
          text: question.question,
          options: [...question.options],
          correctAnswer: Math.max(question.options.findIndex((option) => option === question.correctOption), 0),
          marks: question.marks,
        }))
      )

      const totalMarks = loadedExam.questions.reduce((sum, question) => sum + question.marks, 0)
      const safeTotal = totalMarks || 1
      setPassingPercentage(Math.round((loadedExam.passingMarks / safeTotal) * 100))
      setLoadingExam(false)
    }

    void loadExam()
  }, [editId, router])

  const addQuestion = () => {
    setQuestions([...questions, { id: `question-${Date.now()}-${questions.length}`, text: "", options: ["", "", "", ""], correctAnswer: 0, marks: 2 }])
  }

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return
    setQuestions(questions.filter((_, i) => i !== index))
  }

  const updateQuestion = (index: number, field: string, value: string | number) => {
    const updated = [...questions]
    if (field === "text") updated[index].text = value as string
    else if (field === "correctAnswer") updated[index].correctAnswer = value as number
    else if (field === "marks") updated[index].marks = value as number
    setQuestions(updated)
  }

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const updated = [...questions]
    updated[qIndex].options[oIndex] = value
    setQuestions(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (editId && !window.confirm("Save these changes to the exam? Existing submitted results will be preserved.")) return

    // Validation
    if (!title.trim()) { toast.error("Exam title is required"); return }
    if (!subject) { toast.error("Subject is required"); return }
    if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
      toast.error("End date and time must be after the start date and time")
      return
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 1440) { toast.error("Duration must be between 1 and 1440 minutes"); return }
    if (!Number.isInteger(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) { toast.error("Passing percentage must be between 0 and 100"); return }
    if (questions.some((q) => !q.text.trim())) { toast.error("All questions must have text"); return }
    if (questions.some((q) => q.options.length < 2 || q.options.some((o) => !o.trim()))) { toast.error("All questions need at least two filled options"); return }
    if (questions.some((q) => !Number.isInteger(q.marks) || q.marks < 1)) { toast.error("Question marks must be positive whole numbers"); return }

    const totalMarks = questions.reduce((a, q) => a + q.marks, 0)
    const passingMarks = Math.ceil(totalMarks * (passingPercentage / 100))

    const exam: StoredExam = {
      id: editId || `custom-${Date.now()}`,
      title: title.trim(),
      subject,
      description: description.trim() || `Custom exam for ${subject}`,
      duration,
      totalMarks,
      passingMarks,
      instructions: instructions.trim(),
      questions: questions.map((q) => ({ ...q })),
      status,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      createdBy: user?.name || "Admin",
      isCustom: true,
    }

    const response = await fetch(editId ? `/api/exams/${editId}` : "/api/exams", {
      method: editId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(exam),
    })

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      toast.error(data?.error || "Unable to save exam")
      return
    }

    toast.success(editId ? "Exam updated successfully!" : "Exam created successfully!")
    router.push("/admin/exams")
  }

  if (loadingExam) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        Loading exam editor...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <PlusCircle className="h-6 w-6 text-primary" />
          {editId ? "Update Exam" : "Create New Exam"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {editId
            ? "Edit your custom exam details, questions, and schedule."
            : "Design a new examination with custom questions and settings."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Exam Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Exam Details</CardTitle>
            <CardDescription>Basic information about the examination</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="title">Exam Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Midterm Mathematics Exam" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="subject">Subject</Label>
              <Select value={subject} onValueChange={setSubject} required>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="duration">Duration (minutes)</Label>
              <Input id="duration" type="number" min={5} max={240} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="passing">Passing Percentage (%)</Label>
              <Input id="passing" type="number" min={1} max={100} value={passingPercentage} onChange={(e) => setPassingPercentage(Number(e.target.value))} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="status">Exam Status</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as StoredExam["status"])}>
                <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end text-sm text-muted-foreground">
              Total marks: <span className="ml-1 font-semibold text-foreground">{questions.reduce((sum, question) => sum + (Number.isFinite(question.marks) ? question.marks : 0), 0)}</span>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="start">Start Date</Label>
              <Input id="start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="end">End Date</Label>
              <Input id="end" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description of the exam..." rows={3} />
            </div>
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="instructions">Instructions</Label>
              <Textarea id="instructions" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Instructions shown to students before the exam..." rows={4} />
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Questions ({questions.length})</CardTitle>
                <CardDescription>Add multiple-choice questions with 4 options each</CardDescription>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addQuestion} className="gap-2">
                <PlusCircle className="h-4 w-4" />
                Add Question
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {questions.map((question, qIdx) => (
              <div key={qIdx} className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">Question {qIdx + 1}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Label className="text-xs text-muted-foreground">Marks:</Label>
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={question.marks}
                        onChange={(e) => updateQuestion(qIdx, "marks", Number(e.target.value))}
                        className="h-7 w-16 text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => removeQuestion(qIdx)}
                      disabled={questions.length <= 1}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="sr-only">Remove question</span>
                    </Button>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-3">
                  <Textarea
                    placeholder="Enter question text..."
                    value={question.text}
                    onChange={(e) => updateQuestion(qIdx, "text", e.target.value)}
                    rows={2}
                  />

                  <RadioGroup
                    value={String(question.correctAnswer)}
                    onValueChange={(v) => updateQuestion(qIdx, "correctAnswer", Number(v))}
                  >
                    <div className="grid gap-2 md:grid-cols-2">
                      {question.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2 rounded-md border border-border p-2">
                          <RadioGroupItem value={String(oIdx)} id={`q${qIdx}-o${oIdx}`} />
                          <Input
                            value={opt}
                            onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                            className="h-8 border-0 p-0 shadow-none focus-visible:ring-0"
                          />
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                  <p className="text-xs text-muted-foreground">Select the radio button next to the correct answer</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" className="gap-2">
            <Save className="h-4 w-4" />
            {editId ? "Update Exam" : "Create Exam"}
          </Button>
        </div>
      </form>
    </div>
  )
}
