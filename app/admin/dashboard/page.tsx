"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, FileText, ClipboardCheck, TrendingUp, AlertTriangle, Clock, UserCheck, BarChart3 } from "lucide-react"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts"

type ExamStat = {
  examId: string
  examTitle: string
  subject: string
  totalSubmissions: number
  averageScore: number
  passRate: number
  highestScore: number
  lowestScore: number
}

type Activity = {
  type: string
  message: string
  time: string
}

type DashboardPayload = {
  totalStudents: number
  studentsByDepartment: Record<string, number>
  examStats: ExamStat[]
  recentActivity: Activity[]
}

type ApiExam = {
  id: string
  status: "active" | "upcoming" | "completed"
}

const COLORS = [
  "oklch(0.45 0.18 260)", // primary blue
  "oklch(0.55 0.15 165)", // teal
  "oklch(0.65 0.18 45)",  // orange
  "oklch(0.55 0.20 300)", // purple
  "oklch(0.60 0.15 30)",  // coral
  "oklch(0.50 0.15 200)", // cyan
  "oklch(0.70 0.15 100)", // lime
  "oklch(0.60 0.20 350)", // pink
  "oklch(0.55 0.10 60)",  // brown
  "oklch(0.65 0.20 280)", // violet
]

export default function AdminDashboard() {
  const [payload, setPayload] = useState<DashboardPayload | null>(null)
  const [activeExams, setActiveExams] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const load = async () => {
      setLoading(true)
      try {
        const [dashboardResponse, examsResponse] = await Promise.all([
          fetch("/api/stats/dashboard", { cache: "no-store" }),
          fetch("/api/exams", { cache: "no-store" }),
        ])

        if (!dashboardResponse.ok || !examsResponse.ok) return

        const dashboardData = (await dashboardResponse.json()) as DashboardPayload
        const examsData = (await examsResponse.json()) as { exams: ApiExam[] }

        if (mounted) {
          setPayload(dashboardData)
          setActiveExams(examsData.exams.filter((e) => e.status === "active").length)
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void load()
    return () => {
      mounted = false
    }
  }, [])

  const totalStudents = payload?.totalStudents ?? 0
  const examStats = payload?.examStats ?? []
  const deptDistribution = payload?.studentsByDepartment ?? {}
  const recentActivity = payload?.recentActivity ?? []

  const totalSubmissions = examStats.reduce((a, s) => a + s.totalSubmissions, 0)
  const avgScore = examStats.length > 0
    ? Math.round(examStats.reduce((a, s) => a + s.averageScore, 0) / examStats.length)
    : 0

  const deptData = Object.entries(deptDistribution).map(([name, value]) => ({
    name: name.length > 15 ? name.substring(0, 15) + "..." : name,
    fullName: name,
    value,
  }))

  const submissionChartData = examStats.map((s) => ({
    name: s.examTitle.length > 12 ? s.examTitle.substring(0, 12) + "..." : s.examTitle,
    submissions: s.totalSubmissions,
    avgScore: s.averageScore,
    passRate: s.passRate,
  }))

  // Monthly registrations data (simulated)
  const monthlyData = [
    { month: "Jan", students: 1200, exams: 45 },
    { month: "Feb", students: 1800, exams: 52 },
    { month: "Mar", students: 2400, exams: 68 },
    { month: "Apr", students: 3100, exams: 75 },
    { month: "May", students: 3800, exams: 82 },
    { month: "Jun", students: 4200, exams: 90 },
  ]

  if (loading && !payload) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="text-2xl font-bold text-foreground">{totalStudents.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <FileText className="h-6 w-6 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Active Exams</p>
              <p className="text-2xl font-bold text-foreground">{activeExams}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-chart-3/10">
              <ClipboardCheck className="h-6 w-6 text-chart-3" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Submissions</p>
              <p className="text-2xl font-bold text-foreground">{totalSubmissions.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-chart-5/10">
              <TrendingUp className="h-6 w-6 text-chart-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Average Score</p>
              <p className="text-2xl font-bold text-foreground">{avgScore}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Submissions Per Exam */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Submissions Per Exam
            </CardTitle>
            <CardDescription>Number of submissions and pass rates for each exam</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={submissionChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.01 250)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="oklch(0.50 0.02 250)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.50 0.02 250)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "oklch(1 0 0)",
                      border: "1px solid oklch(0.90 0.01 250)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="submissions" fill="oklch(0.45 0.18 260)" radius={[4, 4, 0, 0]} name="Submissions" />
                  <Bar dataKey="passRate" fill="oklch(0.55 0.15 165)" radius={[4, 4, 0, 0]} name="Pass Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-primary" />
              Students by Department
            </CardTitle>
            <CardDescription>Distribution of 20,000 students across departments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deptData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {deptData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const fullName =
                        (item?.payload as { fullName?: string } | undefined)?.fullName ?? "Department"
                      return [`${Number(value).toLocaleString()} students`, fullName]
                    }}
                    contentStyle={{
                      backgroundColor: "oklch(1 0 0)",
                      border: "1px solid oklch(0.90 0.01 250)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Second Charts Row + Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monthly Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Monthly Trends
            </CardTitle>
            <CardDescription>Student registrations and exam activity over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.01 250)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="oklch(0.50 0.02 250)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="oklch(0.50 0.02 250)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "oklch(1 0 0)",
                      border: "1px solid oklch(0.90 0.01 250)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="students" stroke="oklch(0.45 0.18 260)" strokeWidth={2} dot={{ r: 4 }} name="Students" />
                  <Line type="monotone" dataKey="exams" stroke="oklch(0.55 0.15 165)" strokeWidth={2} dot={{ r: 4 }} name="Exams" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-primary" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest events across the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              {recentActivity.map((activity, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    activity.type === "violation"
                      ? "bg-destructive/10"
                      : activity.type === "submission"
                      ? "bg-primary/10"
                      : "bg-secondary"
                  }`}>
                    {activity.type === "violation" ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                    ) : activity.type === "submission" ? (
                      <ClipboardCheck className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 text-sm">
                    <p className="leading-relaxed text-foreground">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exam Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Exam Performance Overview</CardTitle>
          <CardDescription>Summary statistics for all examinations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-3 text-left font-medium text-muted-foreground">Exam</th>
                  <th className="pb-3 text-left font-medium text-muted-foreground">Subject</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Submissions</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Avg Score</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Pass Rate</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Highest</th>
                </tr>
              </thead>
              <tbody>
                {examStats.map((stat) => (
                  <tr key={stat.examId} className="border-b border-border last:border-0">
                    <td className="py-3 font-medium text-foreground">{stat.examTitle}</td>
                    <td className="py-3 text-muted-foreground">{stat.subject}</td>
                    <td className="py-3 text-right text-foreground">{stat.totalSubmissions}</td>
                    <td className="py-3 text-right">
                      <Badge variant={stat.averageScore >= 60 ? "default" : "secondary"} className="font-mono">
                        {stat.averageScore}%
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <Badge variant={stat.passRate >= 70 ? "default" : "destructive"} className="font-mono">
                        {stat.passRate}%
                      </Badge>
                    </td>
                    <td className="py-3 text-right font-mono text-foreground">{stat.highestScore}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
