"use client"

import { Suspense, useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/lib/auth"
import { BookOpen, ArrowLeft, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"

function getSafeNextPath(next: string | null, role: "admin" | "student") {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return role === "admin" ? "/admin/dashboard" : "/student/dashboard"
  }

  if (role === "student" && next.startsWith("/admin")) {
    return "/student/dashboard"
  }

  if (role === "admin" && next.startsWith("/student")) {
    return "/admin/dashboard"
  }

  return next
}

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login, user, isAdmin, isStudent, isLoading } = useAuth()
  const defaultRole = searchParams.get("role") || "student"
  const nextPath = searchParams.get("next")

  const [role, setRole] = useState<"admin" | "student">(
    defaultRole === "admin" ? "admin" : "student"
  )
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isLoading && user) {
      if (isAdmin) router.replace(getSafeNextPath(nextPath, "admin"))
      else if (isStudent) router.replace(getSafeNextPath(nextPath, "student"))
    }
  }, [user, isAdmin, isStudent, isLoading, nextPath, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsSubmitting(true)

    const success = await login(email, password, role)
    if (success) {
      const destination = getSafeNextPath(nextPath, role)
      const destinationLabel =
        destination === "/admin/create-exam"
          ? "the exam builder"
          : role === "admin"
          ? "the admin dashboard"
          : "the student dashboard"
      toast.success(`Welcome! Redirecting to ${destinationLabel}...`)
      router.push(destination)
    } else {
      setError("Invalid email or password. Please try again.")
      toast.error("Login failed. Please check your credentials.")
    }
    setIsSubmitting(false)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">ExamPortal</span>
          </Link>
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      {/* Login Form */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <Card className="w-full max-w-md border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-foreground">Sign in to ExamPortal</CardTitle>
            <CardDescription>Choose your role and enter your credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs
              value={role}
              onValueChange={(v) => {
                setRole(v as "admin" | "student")
                setError("")
                setEmail("")
                setPassword("")
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="admin">Admin</TabsTrigger>
                <TabsTrigger value="student">Student</TabsTrigger>
              </TabsList>

              <TabsContent value="admin" className="mt-6">
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="admin-email">Email</Label>
                    <Input
                      id="admin-email"
                      type="email"
                      placeholder="yash@examportal.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="admin-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {error && (
                    <p className="text-sm text-destructive">{error}</p>
                  )}
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Sign in as Admin"}
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/login?role=admin&next=/admin/create-exam">
                      Create Exam After Login
                    </Link>
                  </Button>
                  <div className="rounded-md bg-secondary p-3 text-xs text-muted-foreground">
                    <p>Admin passwords are configured by the project owner in .env.local.</p>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="student" className="mt-6">
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="student-email">Email</Label>
                    <Input
                      id="student-email"
                      type="email"
                      placeholder="firstname.lastname1@student.examportal.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="student-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="student-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  {error && (
                    <p className="text-sm text-destructive">{error}</p>
                  )}
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Sign in as Student"}
                  </Button>
                  <div className="rounded-md bg-secondary p-3 text-xs text-muted-foreground">
                    {/* <p className="font-medium text-foreground">Demo: Log in as admin first to find student emails from the Students page.</p> */}
                    {/*<p>{'Password pattern: student{id}@exam (e.g., student1@exam)'}</p>*/}
                    <p>Email: firstname.lastname(Student ID Number)@student.examportal.com</p>
                    <p>Password: student(id)@exam</p>                 
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  )
}
