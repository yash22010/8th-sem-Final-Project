"use client"

import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import Link from "next/link"
import { Shield, Users, BarChart3, Clock, Monitor, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const features = [
  {
    icon: Shield,
    title: "AI-Based Proctoring",
    description: "Real-time face detection, tab switch monitoring, and fullscreen enforcement to ensure exam integrity.",
  },
  {
    icon: Users,
    title: "20,000+ Students",
    description: "Handle large-scale examinations with efficient pagination and instant search across the entire student body.",
  },
  {
    icon: BarChart3,
    title: "Detailed Analytics",
    description: "Comprehensive reports with pass rates, score distributions, and department-wise performance breakdowns.",
  },
  {
    icon: Clock,
    title: "Timed Examinations",
    description: "Configurable exam durations with countdown timers and auto-submission on time expiry.",
  },
  {
    icon: Monitor,
    title: "Secure Environment",
    description: "Copy-paste prevention, right-click blocking, and keyboard shortcut detection for a controlled exam experience.",
  },
  {
    icon: BookOpen,
    title: "Question Bank",
    description: "Pre-built sample exams across 8 subjects with full exam creation and management tools for administrators.",
  },
]

export default function LandingPage() {
  const { user, isAdmin, isStudent, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && user) {
      if (isAdmin) router.replace("/admin/dashboard")
      else if (isStudent) router.replace("/student/dashboard")
    }
  }, [user, isAdmin, isStudent, isLoading, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">ExamPortal</span>
          </div>
          <nav className="hidden items-center gap-6 md:flex">
            <a href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Features</a>
            <a href="#about" className="text-sm text-muted-foreground transition-colors hover:text-foreground">About</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login?role=student">
              <Button variant="ghost" size="sm">Student Login</Button>
            </Link>
            <Link href="/login?role=admin">
              <Button size="sm">Admin Login</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--primary)_0%,transparent_50%)] opacity-[0.08]" />
        <div className="relative mx-auto max-w-7xl px-6 py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-primary" />
              <span>AI-Powered Exam Security</span>
            </div>
            <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground md:text-6xl">
              Secure Online Examinations at Scale
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
              A comprehensive examination platform with AI-based proctoring, supporting 20,000+ students.
              Built for educational institutions that demand security and reliability.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link href="/login?role=student">
                <Button size="lg" className="px-8">
                  Start an Exam
                </Button>
              </Link>
              <Link href="/login?role=admin">
                <Button variant="outline" size="lg" className="px-8">
                  Admin Dashboard
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mx-auto mt-20 grid max-w-4xl grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { value: "20,000+", label: "Students" },
              { value: "8+", label: "Sample Exams" },
              { value: "150+", label: "Questions" },
              { value: "AI", label: "Proctoring" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold text-primary">{stat.value}</div>
                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border bg-card/50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Everything you need for secure examinations
            </h2>
            <p className="mt-4 text-muted-foreground">
              Built with cutting-edge technology to ensure fair and secure online testing.
            </p>
          </div>
          <div className="mx-auto mt-16 grid max-w-5xl gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="border-border bg-card transition-shadow hover:shadow-md">
                <CardContent className="pt-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="mt-4 font-semibold text-foreground">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* About / Credentials Section */}
      <section id="about" className="border-t border-border py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-3xl font-bold tracking-tight text-foreground">
              Quick Start Guide
            </h2>
            <p className="mt-4 text-center text-muted-foreground">
              Configure each admin password in .env.local before signing in.
            </p>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <Card className="border-border">
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-foreground">Admin Login</h3>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="rounded-md bg-secondary p-3">
                      <p className="font-medium text-foreground">Yash Patel</p>
                      <p className="text-muted-foreground">yash@examportal.com</p>
                      <p className="font-mono text-xs text-muted-foreground">ADMIN_YASH_PASSWORD</p>
                    </div>
                    <div className="rounded-md bg-secondary p-3">
                      <p className="font-medium text-foreground">Naiya Patel</p>
                      <p className="text-muted-foreground">naiya@examportal.com</p>
                      <p className="font-mono text-xs text-muted-foreground">ADMIN_NAIYA_PASSWORD</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="pt-6">
                  <h3 className="font-semibold text-foreground">Student Login</h3>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="rounded-md bg-secondary p-3">
                      <p className="font-medium text-foreground">First student in system</p>
                      <p className="text-muted-foreground">Check the admin student list for emails</p>
                      <p className="font-mono text-xs text-muted-foreground">{'Password: student{id}@exam'}</p>
                    </div>
                    <p className="text-muted-foreground">
                      Log in as admin first, find any student email from the Students page, then use the password pattern above with their student ID.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-8">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <p className="text-sm text-muted-foreground">
            ExamPortal - Online Examination System with AI-Based Proctoring. Built by Yash Patel & Naiya Patel.
          </p>
        </div>
      </footer>
    </div>
  )
}
