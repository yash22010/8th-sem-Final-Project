"use client"

import { StudentTable } from "@/components/student-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users } from "lucide-react"

export default function StudentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Users className="h-6 w-6 text-primary" />
          Student Management
        </h1>
        <p className="mt-1 text-muted-foreground">
          Browse, add, remove, and search through the student directory. Click any row to view details.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Student Directory</CardTitle>
          <CardDescription>Search, filter by department, add new students, and remove existing ones</CardDescription>
        </CardHeader>
        <CardContent>
          <StudentTable />
        </CardContent>
      </Card>
    </div>
  )
}
