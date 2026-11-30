"use client"

import { useState, useMemo, useCallback, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, ChevronLeft, ChevronRight, X, PlusCircle, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"

const PAGE_SIZE = 50

type Student = {
  id: string
  studentId: number
  name: string
  email: string
  enrollmentNumber: string
  department: string
  semester: number
  avatar: string
  joinDate: string
  status: "active" | "inactive"
  password?: string
  isCustom?: boolean
}

type StudentFormState = {
  name: string
  email: string
  password: string
  enrollmentNumber: string
  department: string
  semester: string
  status: "active" | "inactive"
}

export function StudentTable() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [department, setDepartment] = useState<string>("")
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [total, setTotal] = useState(0)
  const [departments, setDepartments] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [deleteStudent, setDeleteStudent] = useState<Student | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [newStudent, setNewStudent] = useState<StudentFormState>({
    name: "",
    email: "",
    password: "",
    enrollmentNumber: "",
    department: "",
    semester: "1",
    status: "active" as "active" | "inactive",
  })
  const [editStudent, setEditStudent] = useState<StudentFormState>({
    name: "",
    email: "",
    password: "",
    enrollmentNumber: "",
    department: "",
    semester: "1",
    status: "active",
  })

  useEffect(() => {
    let mounted = true

    const loadDepartments = async () => {
      try {
        const response = await fetch("/api/students/departments", { cache: "no-store" })
        if (!response.ok) return
        const data = (await response.json()) as { departments: string[] }
        if (mounted) setDepartments(data.departments)
      } catch {
        // ignore
      }
    }

    void loadDepartments()
    return () => {
      mounted = false
    }
  }, [])

  const loadStudents = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })

      if (search.trim()) params.set("search", search.trim())
      if (department) params.set("department", department)

      const response = await fetch(`/api/students?${params.toString()}`, { cache: "no-store" })
      if (!response.ok) return

      const data = (await response.json()) as { students: Student[]; total: number }
      setStudents(data.students)
      setTotal(data.total)
    } catch {
      setStudents([])
      setTotal(0)
    } finally {
      setIsLoading(false)
    }
  }, [department, page, search])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStudents()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadStudents])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const handleSearch = useCallback(() => {
    setSearch(searchInput)
    setPage(1)
  }, [searchInput])

  const handleClearSearch = useCallback(() => {
    setSearchInput("")
    setSearch("")
    setPage(1)
  }, [])

  const handleDeptChange = useCallback((value: string) => {
    setDepartment(value === "all" ? "" : value)
    setPage(1)
  }, [])

  const populateStudentForm = useCallback((student: Student): StudentFormState => ({
    name: student.name,
    email: student.email,
    password: student.password || `student${student.studentId}@exam`,
    enrollmentNumber: student.enrollmentNumber,
    department: student.department,
    semester: String(student.semester),
    status: student.status,
  }), [])

  const resetNewStudent = useCallback(() => {
    setNewStudent({
      name: "",
      email: "",
      password: "",
      enrollmentNumber: "",
      department: "",
      semester: "1",
      status: "active",
    })
  }, [])

  const openEditDialog = useCallback((student: Student) => {
    setEditingStudent(student)
    setEditStudent(populateStudentForm(student))
    setIsEditDialogOpen(true)
  }, [populateStudentForm])

  const handleCreateStudent = useCallback(async () => {
    if (!newStudent.name.trim() || !newStudent.email.trim() || !newStudent.password.trim() || !newStudent.enrollmentNumber.trim() || !newStudent.department) {
      toast.error("Please fill all required student fields")
      return
    }

    setIsCreating(true)
    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newStudent,
          semester: Number(newStudent.semester),
        }),
      })

      const data = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        toast.error(data?.error || "Unable to add student")
        return
      }

      toast.success("Student added successfully")
      setIsCreateDialogOpen(false)
      resetNewStudent()
      setPage(1)
      setSearch("")
      setSearchInput("")
      setDepartment("")
      await loadStudents()
    } finally {
      setIsCreating(false)
    }
  }, [loadStudents, newStudent, resetNewStudent])

  const handleDeleteStudent = useCallback(async () => {
    if (!deleteStudent) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/students/${deleteStudent.studentId}`, {
        method: "DELETE",
      })
      const data = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        toast.error(data?.error || "Unable to remove student")
        return
      }

      toast.success("Student removed successfully")
      if (selectedStudent?.studentId === deleteStudent.studentId) {
        setSelectedStudent(null)
      }
      setDeleteStudent(null)
      await loadStudents()
    } finally {
      setIsDeleting(false)
    }
  }, [deleteStudent, loadStudents, selectedStudent])

  const handleEditStudent = useCallback(async () => {
    if (!editingStudent) return
    if (!editStudent.name.trim() || !editStudent.email.trim() || !editStudent.password.trim() || !editStudent.enrollmentNumber.trim() || !editStudent.department) {
      toast.error("Please fill all required student fields")
      return
    }

    setIsEditing(true)
    try {
      const response = await fetch(`/api/students/${editingStudent.studentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editStudent,
          semester: Number(editStudent.semester),
        }),
      })

      const data = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        toast.error(data?.error || "Unable to update student")
        return
      }

      toast.success("Student updated successfully")
      setIsEditDialogOpen(false)
      setEditingStudent(null)
      setSelectedStudent(null)
      await loadStudents()
    } finally {
      setIsEditing(false)
    }
  }, [editStudent, editingStudent, loadStudents])

  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endIndex = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total)

  const visiblePages = useMemo(() => {
    if (totalPages <= 1) return [1]
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1)
    if (page <= 3) return [1, 2, 3, 4, 5]
    if (page >= totalPages - 2) return [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
    return [page - 2, page - 1, page, page + 1, page + 2]
  }, [page, totalPages])

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or enrollment..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9 pr-9"
          />
          {searchInput && (
            <button
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button onClick={handleSearch} size="sm">Search</Button>
        <Select value={department || "all"} onValueChange={handleDeptChange}>
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          onClick={() => {
            resetNewStudent()
            setIsCreateDialogOpen(true)
          }}
          className="gap-2"
        >
          <PlusCircle className="h-4 w-4" />
          Add Student
        </Button>
      </div>

      {/* Results info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p>Showing {startIndex.toLocaleString()} - {endIndex.toLocaleString()} of {total.toLocaleString()} students</p>
        <p>Page {total === 0 ? 0 : page} of {Math.max(totalPages, 1).toLocaleString()}</p>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Student</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Enrollment</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Department</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Semester</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr
                key={student.studentId}
                className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/30"
                onClick={() => setSelectedStudent(student)}
              >
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{student.studentId}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={student.avatar} />
                      <AvatarFallback className="bg-primary/10 text-xs text-primary">
                        {student.name.split(" ").map((n) => n[0]).join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-foreground">{student.name}</p>
                      <p className="text-xs text-muted-foreground">{student.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-foreground">{student.enrollmentNumber}</td>
                <td className="px-4 py-3 text-foreground">{student.department}</td>
                <td className="px-4 py-3 text-center text-foreground">{student.semester}</td>
                <td className="px-4 py-3">
                  <Badge variant={student.status === "active" ? "default" : "secondary"}>
                    {student.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={(event) => {
                        event.stopPropagation()
                        openEditDialog(student)
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit student</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(event) => {
                        event.stopPropagation()
                        setDeleteStudent(student)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Remove student</span>
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && students.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No students found for the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(1)}
            disabled={page === 1}
          >
            First
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only">Previous page</span>
          </Button>
        </div>

        <div className="flex items-center gap-1">
          {visiblePages.map((pageNum) => (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setPage(pageNum)}
            >
              {pageNum}
            </Button>
          ))}
          {totalPages > 5 && page < totalPages - 2 && (
            <>
              <span className="px-1 text-muted-foreground">...</span>
              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setPage(totalPages)}
              >
                {totalPages}
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || totalPages === 0}
          >
            <ChevronRight className="h-4 w-4" />
            <span className="sr-only">Next page</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(totalPages)}
            disabled={page === totalPages || totalPages === 0}
          >
            Last
          </Button>
        </div>
      </div>

      {/* Student Detail Dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>Complete information for the selected student</DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={selectedStudent.avatar} />
                  <AvatarFallback className="bg-primary/10 text-lg text-primary">
                    {selectedStudent.name.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{selectedStudent.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedStudent.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-border p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Student ID</p>
                  <p className="font-mono text-sm text-foreground">#{selectedStudent.studentId}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Enrollment</p>
                  <p className="font-mono text-sm text-foreground">{selectedStudent.enrollmentNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Department</p>
                  <p className="text-sm text-foreground">{selectedStudent.department}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Semester</p>
                  <p className="text-sm text-foreground">{selectedStudent.semester}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Join Date</p>
                  <p className="text-sm text-foreground">{selectedStudent.joinDate}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant={selectedStudent.status === "active" ? "default" : "secondary"}>
                    {selectedStudent.status}
                  </Badge>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Password (for demo)</p>
                  <p className="font-mono text-sm text-foreground">
                    {selectedStudent.password || `student${selectedStudent.studentId}@exam`}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    openEditDialog(selectedStudent)
                    setSelectedStudent(null)
                  }}
                  className="gap-2"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Student
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Student</DialogTitle>
            <DialogDescription>Create a new student record for the admin-managed directory.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="student-name">Full Name</Label>
              <Input
                id="student-name"
                value={newStudent.name}
                onChange={(event) => setNewStudent((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Aarya Mehta"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="student-email">Email</Label>
              <Input
                id="student-email"
                type="email"
                value={newStudent.email}
                onChange={(event) => setNewStudent((current) => ({ ...current, email: event.target.value }))}
                placeholder="aarya.mehta@student.examportal.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="student-password">Password</Label>
              <Input
                id="student-password"
                value={newStudent.password}
                onChange={(event) => setNewStudent((current) => ({ ...current, password: event.target.value }))}
                placeholder="Create a login password"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="student-enrollment">Enrollment Number</Label>
              <Input
                id="student-enrollment"
                value={newStudent.enrollmentNumber}
                onChange={(event) => setNewStudent((current) => ({ ...current, enrollmentNumber: event.target.value }))}
                placeholder="ENR-2026-20001"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Department</Label>
                <Select
                  value={newStudent.department}
                  onValueChange={(value) => setNewStudent((current) => ({ ...current, department: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((entry) => (
                      <SelectItem key={entry} value={entry}>
                        {entry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="student-semester">Semester</Label>
                <Input
                  id="student-semester"
                  type="number"
                  min={1}
                  max={8}
                  value={newStudent.semester}
                  onChange={(event) => setNewStudent((current) => ({ ...current, semester: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select
                value={newStudent.status}
                onValueChange={(value: "active" | "inactive") =>
                  setNewStudent((current) => ({ ...current, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} disabled={isCreating}>
                Cancel
              </Button>
              <Button onClick={() => void handleCreateStudent()} disabled={isCreating}>
                {isCreating ? "Adding..." : "Add Student"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open)
          if (!open) setEditingStudent(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
            <DialogDescription>Update the selected student record from the admin panel.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-student-name">Full Name</Label>
              <Input
                id="edit-student-name"
                value={editStudent.name}
                onChange={(event) => setEditStudent((current) => ({ ...current, name: event.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-student-email">Email</Label>
              <Input
                id="edit-student-email"
                type="email"
                value={editStudent.email}
                onChange={(event) => setEditStudent((current) => ({ ...current, email: event.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-student-password">Password</Label>
              <Input
                id="edit-student-password"
                value={editStudent.password}
                onChange={(event) => setEditStudent((current) => ({ ...current, password: event.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-student-enrollment">Enrollment Number</Label>
              <Input
                id="edit-student-enrollment"
                value={editStudent.enrollmentNumber}
                onChange={(event) => setEditStudent((current) => ({ ...current, enrollmentNumber: event.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Department</Label>
                <Select
                  value={editStudent.department}
                  onValueChange={(value) => setEditStudent((current) => ({ ...current, department: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((entry) => (
                      <SelectItem key={entry} value={entry}>
                        {entry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-student-semester">Semester</Label>
                <Input
                  id="edit-student-semester"
                  type="number"
                  min={1}
                  max={8}
                  value={editStudent.semester}
                  onChange={(event) => setEditStudent((current) => ({ ...current, semester: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select
                value={editStudent.status}
                onValueChange={(value: "active" | "inactive") =>
                  setEditStudent((current) => ({ ...current, status: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isEditing}>
                Cancel
              </Button>
              <Button onClick={() => void handleEditStudent()} disabled={isEditing}>
                {isEditing ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteStudent} onOpenChange={(open: boolean) => !open && setDeleteStudent(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Student</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove {deleteStudent?.name ?? "this student"} from the admin panel and delete any stored submissions tied to that student.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDeleteStudent()} disabled={isDeleting}>
              {isDeleting ? "Removing..." : "Remove Student"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
