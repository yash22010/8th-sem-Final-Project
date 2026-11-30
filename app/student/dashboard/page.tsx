'use client'

import { useAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getAllExams, getStudentSubmissions } from '@/lib/exam-store'
import { ExamCard } from '@/components/exam-card'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Exam } from '@/lib/types'

export default function StudentDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [submissions, setSubmissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!user || user.role !== 'student') {
      router.push('/login')
      return
    }

    const load = async () => {
      const [allExams, studentSubmissions] = await Promise.all([
        getAllExams(),
        getStudentSubmissions(user.id),
      ])

      setExams(allExams)
      setSubmissions(studentSubmissions)
      setLoading(false)
    }

    load()
  }, [user, router])

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(clock)
  }, [])

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  const ongoingExams = exams.filter(
    (e) => now >= new Date(e.startDate) && now <= new Date(e.endDate)
  )
  const completedExams = exams.filter((e) =>
    submissions.some((s) => s.examId === e.id)
  )
  const upcomingExams = exams.filter((e) => now < new Date(e.startDate))

  const avgScore =
    submissions.length > 0
      ? (submissions.reduce((sum, s) => sum + (s.score || 0), 0) / submissions.length).toFixed(1)
      : 0

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-foreground mb-2">Welcome, {user?.name}!</h1>
        <p className="text-muted-foreground">Track your exams and monitor your progress</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{exams.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Available exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{completedExams.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Exams submitted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{ongoingExams.length}</div>
            <p className="text-xs text-muted-foreground mt-2">Available now</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{avgScore}</div>
            <p className="text-xs text-muted-foreground mt-2">Across all exams</p>
          </CardContent>
        </Card>
      </div>

      {/* Exams Tabs */}
      <Tabs defaultValue="ongoing" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="ongoing">
            Available Now ({ongoingExams.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming">
            Upcoming ({upcomingExams.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedExams.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ongoing" className="space-y-4">
          {ongoingExams.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground">
                No exams available right now. Check back later!
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ongoingExams.map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  now={now}
                  studentHasSubmitted={submissions.some((s) => s.examId === exam.id)}
                  submission={submissions.find((s) => s.examId === exam.id)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingExams.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground">
                No upcoming exams scheduled.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} now={now} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedExams.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground">
                You have not completed any exams yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {completedExams.map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  now={now}
                  studentHasSubmitted={true}
                  submission={submissions.find((s) => s.examId === exam.id)}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
