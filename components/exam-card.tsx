'use client'

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { format } from 'date-fns'
import { Clock, Users, BookOpen } from 'lucide-react'
import type { Exam } from '@/lib/types'

interface ExamCardProps {
  exam: Exam
  studentHasSubmitted?: boolean
  submission?: any
  now?: Date
}

export function ExamCard({ exam, studentHasSubmitted, submission, now = new Date() }: ExamCardProps) {
  const isPastDue = now > new Date(exam.endDate)
  const isNotStarted = now < new Date(exam.startDate)
  const isOngoing = now >= new Date(exam.startDate) && now <= new Date(exam.endDate)

  let statusColor = 'bg-gray-100 text-gray-800'
  let statusText = 'Not Started'

  if (studentHasSubmitted) {
    statusColor = 'bg-green-100 text-green-800'
    statusText = `Completed - Score: ${submission?.score || 0}/${exam.totalMarks}`
  } else if (isPastDue) {
    statusColor = 'bg-red-100 text-red-800'
    statusText = 'Expired'
  } else if (isOngoing) {
    statusColor = 'bg-blue-100 text-blue-800'
    statusText = 'In Progress'
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 pb-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <CardTitle className="text-xl">{exam.title}</CardTitle>
            <CardDescription>{exam.subject}</CardDescription>
          </div>
          <Badge className={statusColor}>{statusText}</Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <p className="text-sm text-muted-foreground mb-4">{exam.description}</p>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="font-medium">{exam.duration} mins</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Questions</p>
              <p className="font-medium">{exam.questions.length}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Total Marks</p>
              <p className="font-medium">{exam.totalMarks}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Proctoring</span>
            <Badge variant={exam.requiresProctoring ? 'default' : 'secondary'} className="text-xs">
              {exam.requiresProctoring ? 'Enabled' : 'None'}
            </Badge>
          </div>
        </div>

        <div className="mt-4 p-3 bg-muted rounded-lg text-xs">
          <p className="text-muted-foreground">
            <span className="font-semibold">Starts:</span> {format(new Date(exam.startDate), 'MMM dd, yyyy HH:mm')}
          </p>
          <p className="text-muted-foreground">
            <span className="font-semibold">Ends:</span> {format(new Date(exam.endDate), 'MMM dd, yyyy HH:mm')}
          </p>
        </div>
      </CardContent>

      <CardFooter className="bg-muted/50 pt-4">
        {studentHasSubmitted ? (
          <Button variant="outline" className="w-full" asChild>
            <Link href={`/student/results/${exam.id}`}>View Results</Link>
          </Button>
        ) : isOngoing ? (
          <Button className="w-full" asChild>
            <Link href={`/student/exam/${exam.id}`}>Take Exam</Link>
          </Button>
        ) : (
          <Button disabled className="w-full">
            {isNotStarted ? 'Not Started' : 'Expired'}
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
