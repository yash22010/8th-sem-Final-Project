"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import type { Exam } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { FileText, PlusCircle, Clock, Award, Users, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"

export default function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([])
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    const loadExams = async () => {
      const response = await fetch("/api/exams", { cache: "no-store" })
      const data = (await response.json()) as { exams: Exam[] }
      setExams(data.exams)
    }

    loadExams()
  }, [])

  const handleDelete = async (id: string) => {
    const response = await fetch(`/api/exams/${id}`, { method: "DELETE" })
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      toast.error(data?.error || "Unable to delete exam")
      return
    }
    const refreshResponse = await fetch("/api/exams", { cache: "no-store" })
    const data = (await refreshResponse.json()) as { exams: Exam[] }
    setExams(data.exams)
    setDeleteId(null)
    toast.success("Exam deleted successfully")
  }

  const statusColor = (status: string) => {
    switch (status) {
      case "active": return "default"
      case "upcoming": return "secondary"
      case "completed": return "outline"
      default: return "secondary" as const
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <FileText className="h-6 w-6 text-primary" />
            Exam Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            View, manage, and organize all examinations.
          </p>
        </div>
        <Link href="/admin/create-exam">
          <Button className="gap-2">
            <PlusCircle className="h-4 w-4" />
            Create Exam
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {exams.map((exam) => (
          <Card key={exam.id} className="flex flex-col">
            <CardHeader className="flex-1">
              <div className="flex items-start justify-between">
                <Badge variant={statusColor(exam.status) as "default" | "secondary" | "outline"}>
                  {exam.status}
                </Badge>
                <>
                  <div className="flex items-center gap-1">
                    <Link href={`/admin/create-exam?edit=${exam.id}`}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Update exam</span>
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteId(exam.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete exam</span>
                    </Button>
                  </div>
                </>
              </div>
              <CardTitle className="mt-2 text-base">{exam.title}</CardTitle>
              <CardDescription className="line-clamp-2">{exam.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{exam.duration} min</span>
                </div>
                <div className="flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" />
                  <span>{exam.totalMarks} marks</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  <span>{exam.questions.length} questions</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>By {exam.createdBy}</span>
                <span>{exam.subject}</span>
              </div>
              <>
                <Link href={`/admin/create-exam?edit=${exam.id}`} className="mt-4 block">
                  <Button variant="outline" className="w-full gap-2">
                    <Pencil className="h-4 w-4" />
                    Update Exam
                  </Button>
                </Link>
              </>
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exam</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this exam? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && void handleDelete(deleteId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
