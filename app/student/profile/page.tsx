'use client'

import { useAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getAllExams, getStudentSubmissions } from '@/lib/exam-store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { LogOut, User, TrendingUp, BookOpen } from 'lucide-react'
import type { Exam } from '@/lib/types'

interface StudentStats {
  totalExams: number
  completedExams: number
  averageScore: number
  highestScore: number
  lowestScore: number
  passingRate: number
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [submissions, setSubmissions] = useState<any[]>([])
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [loading, setLoading] = useState(true)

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

      if (studentSubmissions.length > 0) {
        const scores = studentSubmissions.map((s) => s.score)
        const passedCount = studentSubmissions.filter((s) => {
          const exam = allExams.find((e) => e.id === s.examId)
          return exam && (s.score / exam.totalMarks) * 100 >= 40
        }).length

        setStats({
          totalExams: allExams.length,
          completedExams: studentSubmissions.length,
          averageScore: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)),
          highestScore: Math.max(...scores),
          lowestScore: Math.min(...scores),
          passingRate: Number(((passedCount / studentSubmissions.length) * 100).toFixed(1)),
        })
      } else {
        setStats({
          totalExams: allExams.length,
          completedExams: 0,
          averageScore: 0,
          highestScore: 0,
          lowestScore: 0,
          passingRate: 0,
        })
      }

      setLoading(false)
    }

    load()
  }, [user, router])

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  if (loading || !user || !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    )
  }

  // Prepare data for charts
  const scoreData = submissions
    .sort((a, b) => a.submittedAt - b.submittedAt)
    .map((submission, idx) => {
      const exam = exams.find((e) => e.id === submission.examId)
      return {
        name: `Exam ${idx + 1}`,
        score: submission.score,
        maxMarks: exam?.totalMarks || 0,
        percentage: exam ? (submission.score / exam.totalMarks) * 100 : 0,
      }
    })

  const subjectScores = exams.map((exam) => {
    const examSubmissions = submissions.filter((s) => s.examId === exam.id)
    const avgScore =
      examSubmissions.length > 0
        ? examSubmissions.reduce((sum, s) => sum + (s.score || 0), 0) / examSubmissions.length
        : 0
    return {
      name: exam.subject,
      averageScore: Math.round(avgScore),
      examCount: examSubmissions.length,
    }
  })

  return (
    <div className="space-y-8">
      {/* Profile Header */}
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              {user.name}
            </h1>
            <p className="text-muted-foreground mt-2">{user.email}</p>
            <p className="text-sm text-muted-foreground mt-1">Student ID: {String(user.id).substring(0, 8)}</p>
          </div>

          <Button variant="outline" onClick={handleLogout} className="gap-2">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalExams}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedExams}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.averageScore}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Best Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.highestScore}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.passingRate}%</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Analytics */}
      {submissions.length > 0 && (
        <Tabs defaultValue="progress" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="progress">Progress</TabsTrigger>
            <TabsTrigger value="subjects">By Subject</TabsTrigger>
          </TabsList>

          <TabsContent value="progress" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Score Progression</CardTitle>
                <CardDescription>Your exam scores over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={scoreData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip
                      formatter={(value: any) => [`${value}%`, 'Score %']}
                    />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subjects" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance by Subject</CardTitle>
                <CardDescription>Average scores across different subjects</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={subjectScores}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="averageScore" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Recent Exams */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Exam History</h2>
        {submissions.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              No exams taken yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {submissions
              .sort((a, b) => b.submittedAt - a.submittedAt)
              .slice(0, 10)
              .map((submission) => {
                const exam = exams.find((e) => e.id === submission.examId)
                if (!exam) return null
                const percentage = (submission.score / exam.totalMarks) * 100
                const isPassed = percentage >= 40

                return (
                  <Card key={submission.examId} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold">{exam.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {exam.subject} • {new Date(submission.submittedAt).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="text-right mr-4">
                          <p className="text-lg font-bold">{submission.score}/{exam.totalMarks}</p>
                          <p className="text-sm text-muted-foreground">{percentage.toFixed(1)}%</p>
                        </div>

                        <Badge className={isPassed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          {isPassed ? 'Passed' : 'Failed'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
          </div>
        )}
      </div>
    </div>
  )
}
