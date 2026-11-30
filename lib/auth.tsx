"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"

type User = {
  id: string
  name: string
  email: string
  role: "admin" | "student"
  avatar?: string
  studentId?: number
  enrollmentNumber?: string
  department?: string
  semester?: number
  joinDate?: string
  status?: "active" | "inactive"
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string, role: "admin" | "student") => Promise<boolean>
  logout: () => void
  isAdmin: boolean
  isStudent: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem("exam_user")
        if (stored) {
          setUser(JSON.parse(stored))
        }
      } catch {
        // ignore
      }
      setIsLoading(false)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!user || user.role !== "student" || user.studentId === undefined) return

    let active = true
    const validateSession = async () => {
      try {
        const response = await fetch(`/api/auth/session?studentId=${user.studentId}`, {
          cache: "no-store",
        })
        if (!response.ok && active) {
          setUser(null)
          localStorage.removeItem("exam_user")
        }
      } catch {
        // Keep the current session when a transient network failure occurs.
      }
    }

    void validateSession()
    const interval = window.setInterval(() => {
      void validateSession()
    }, 5000)
    window.addEventListener("focus", validateSession)

    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener("focus", validateSession)
    }
  }, [user])

  const login = useCallback(async (email: string, password: string, role: "admin" | "student"): Promise<boolean> => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      })

      if (!response.ok) return false

      const data = (await response.json()) as { user?: User }
      if (!data.user) return false

      setUser(data.user)
      localStorage.setItem("exam_user", JSON.stringify(data.user))
      return true
    } catch {
      return false
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem("exam_user")
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAdmin: user?.role === "admin",
        isStudent: user?.role === "student",
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
