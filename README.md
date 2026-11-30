# AI Proctored Exam Portal

A full-stack online examination portal with role-based dashboards (Admin and Student) and integrated AI proctoring.

This repository contains:
- A Next.js web application for exam management and taking exams.
- A Python FastAPI microservice for real-time AI proctoring.

## Features

### Core Portal
- Admin dashboard for exams, students, reports, and submissions
- Student dashboard for exams, profile, and results
- Role-based flows for authentication and navigation
- API routes for auth, exams, reports, stats, students, submissions, and proctoring

### AI Proctoring
- Browser-side proctoring checks in the exam flow
- Real-time proctoring microservice with WebSocket stream processing
- Detection support for:
  - Face missing
  - Multiple faces
  - Eye gaze/look-away
  - Suspicious head pose
  - Unauthorized object/phone (YOLOv8)
  - Audio/noise anomalies
  - Frontend behavior signals (tab switch, screen sharing, recording heuristic, camera/mic disabled)
- Weighted cheating score and violation logs

## Tech Stack

### Frontend / App
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4
- Radix UI + shadcn-style components

### AI Service
- FastAPI
- OpenCV
- MediaPipe
- Ultralytics YOLOv8
- NumPy
- SQLite (violation/session storage)

## Project Structure

```text
.
|-- app/                       # Next.js app router pages and API routes
|-- components/                # Reusable UI components
|-- hooks/                     # Custom hooks
|-- lib/                       # Domain logic, stores, proctoring helpers, types
|-- public/                    # Static assets
|-- styles/                    # Styling files
|-- ai-proctoring-service/     # FastAPI real-time proctoring microservice
|-- PROCTORING_*.md            # Detailed proctoring docs
|-- STUDENT_PROCTORING_GUIDE.md
|-- AI_PROCTORING_FEATURES.md
|-- README.md
```

## Prerequisites

- Node.js 20.x or 22.x (LTS recommended)
- pnpm 9+
- Python 3.10+
- Webcam and microphone for proctoring flows

## Setup and Run

### 1) Web App (Next.js)

```powershell
pnpm install
pnpm dev
```

App runs by default on:
- http://localhost:3000

### 2) AI Proctoring Service (FastAPI)

```powershell
cd ai-proctoring-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m app.main
```

Service runs by default on:
- http://localhost:8001

## Environment Notes

Copy `.env.example` to `.env.local` and set strong, unique admin passwords before using the web app. Never commit `.env.local` or share its values. The proctoring service can also be configured with environment variables to forward violations to the app backend endpoint.

## API Overview

### Web App API Routes
- `/api/auth`
- `/api/exams`
- `/api/health`
- `/api/proctoring`
- `/api/reports`
- `/api/stats`
- `/api/students`
- `/api/submissions`

### Proctoring Service Endpoints
- `GET /health`
- `GET /sessions/{exam_id}/{student_id}`
- `GET /violations?exam_id=&student_id=&limit=`
- `WS /ws/proctor/{exam_id}/{student_id}`

## Documentation

- `PROCTORING_README.md` - Proctoring documentation index
- `PROCTORING_SYSTEM.md` - Technical architecture and detection details
- `PROCTORING_ADMIN_GUIDE.md` - Admin interpretation and decision guide
- `STUDENT_PROCTORING_GUIDE.md` - Student-facing expectations and tips
- `AI_PROCTORING_FEATURES.md` - Feature checklist and implementation notes
- `PROCTORING_IMPLEMENTATION_SUMMARY.md` - Build summary

## Troubleshooting

### Error: Cannot find module ... node_modules/next/dist/bin/next

If `pnpm dev` fails with missing Next.js binary:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force pnpm-lock.yaml
pnpm store prune
pnpm install
pnpm dev
```

If issue persists:
- Use Node.js LTS (20 or 22), then reinstall dependencies.
- Verify Next is present: `pnpm why next`

### Port already in use

- Change app port:

```powershell
pnpm dev -- -p 3001
```

- Or stop process currently using the port.

## Scripts

From repository root:

```powershell
pnpm dev      # Start Next.js dev server
pnpm build    # Build production app
pnpm start    # Start production app
pnpm lint     # Run lint checks
```

## Status

This project includes both a complete exam portal workflow and a production-style AI proctoring pipeline for educational integrity use cases.
