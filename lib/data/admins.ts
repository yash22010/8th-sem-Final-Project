export interface Admin {
  id: string
  name: string
  email: string
  passwordEnv: "ADMIN_YASH_PASSWORD" | "ADMIN_NAIYA_PASSWORD"
  role: "admin"
  avatar: string
}

export const admins: Admin[] = [
  {
    id: "admin-1",
    name: "Yash Patel",
    email: "yash@examportal.com",
    passwordEnv: "ADMIN_YASH_PASSWORD",
    role: "admin",
    avatar: "https://api.dicebear.com/7.x/initials/svg?seed=YP&backgroundColor=1e40af",
  },
  {
    id: "admin-2",
    name: "Naiya Patel",
    email: "naiya@examportal.com",
    passwordEnv: "ADMIN_NAIYA_PASSWORD",
    role: "admin",
    avatar: "https://api.dicebear.com/7.x/initials/svg?seed=NP&backgroundColor=1e40af",
  },
]

export function authenticateAdmin(email: string, password: string): Admin | null {
  const admin = admins.find((a) => a.email.toLowerCase() === email.toLowerCase())
  if (!admin) return null

  const configuredPassword = process.env[admin.passwordEnv]
  return configuredPassword && configuredPassword === password ? admin : null
}
