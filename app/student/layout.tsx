"use client"

import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { StudentNavbar } from "@/components/navbar"

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { user, isStudent, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && (!user || !isStudent)) {
      router.replace("/login?role=student")
    }
  }, [user, isStudent, isLoading, router])

  if (isLoading || !user || !isStudent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <StudentNavbar />
      <main className="mx-auto max-w-7xl px-6 py-6">
        {children}
      </main>
    </div>
  )
}
