# ResumeIQ — Job & Internship Portal with Resume ATS Analyzer

A full-stack web application built for managing job and internship postings, candidate applications, role-based dashboards, and resume ATS feedback.

## Overview

ResumeIQ brings candidates, recruiters, and admins into one platform:
- **Candidates** can build their profile, upload PDF/DOCX resumes for ATS scoring and feedback, browse and filter open jobs, apply with a cover note, track application statuses, and view notifications.
- **Recruiters** can set up a company profile, create/edit/delete job and internship listings, filter applicants by role, inspect candidate resumes and ATS scores, update statuses (`Shortlisted`, `Interview`, `Rejected`), and send feedback notes.
- **Admins** can monitor platform activity, manage user roles and account status, verify or reject company profiles, and moderate reported job listings.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express, Multer, `pdf-parse`, Mammoth, `@google/genai`
- **Database:** MySQL (`mysql2/promise`)
- **Auth & Security:** JWT (`httpOnly` cookies), `bcryptjs`, role-based authorization middleware, rate limiting

## Project Structure

```text
├── Backend/
│   ├── controllers/    # Auth, portal, recruiter, admin, and resume handlers
│   ├── middleware/     # JWT verification, RBAC role guards, security headers & rate limiting
│   ├── routes/         # Modular Express routers
│   ├── services/       # Schema setup/seeding, caching, job indexer, storage helper
│   ├── database.js     # MySQL pool configuration (supports local & cloud TLS)
│   ├── index.js        # Express server entry point
│   └── .env.example
├── Frontend/
│   ├── src/
│   │   ├── api/        # REST API client wrapper
│   │   ├── components/ # Sidebar, forms, job board, applications, resume analyzer
│   │   ├── pages/      # Landing page and role-specific dashboards
│   │   └── App.jsx
│   ├── vercel.json     # SPA route rewrites for production
│   └── .env.example
└── README.md
```

## Database Tables

Tables are created automatically when the backend starts (`Backend/services/portalSchema.js`):

- `users` — accounts with `role` (`candidate`, `recruiter`, `admin`) and `is_active`
- `candidate_profiles` — bio, education, skills, GitHub, LinkedIn, and portfolio links
- `companies` — employer details and verification status (`pending`, `verified`, `rejected`)
- `portal_jobs` — job/internship listings, skills, deadline, status, and report flags
- `applications` — candidate applications with `UNIQUE(job_id, candidate_id)` duplicate prevention
- `notifications` — alerts triggered on application submission and status updates
- `user_documents` & `ai_parsed_data` — uploaded resume metadata and parsed ATS details
- `live_jobs` & `job_match_cache` — recently indexed external job listings and match cache

## Main API Routes

| Method | Route | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Public | Register as candidate or recruiter |
| `POST` | `/api/login` | Public | Sign in and set session cookie |
| `POST` | `/api/logout` | Any auth | Clear session cookie |
| `GET` | `/api/me` | Any auth | Get current logged-in user |
| `PUT` | `/api/auth/password` | Any auth | Change account password |
| `GET / PUT` | `/api/profile` | Any auth | View or update candidate profile & links |
| `GET` | `/api/portal/jobs` | Public | Search & filter open jobs with pagination |
| `GET` | `/api/portal/jobs/:id` | Public | View single job and company details |
| `POST` | `/api/portal/jobs/:id/report` | Any auth | Report a job listing |
| `POST` | `/api/applications` | Candidate | Submit application (blocks duplicates) |
| `GET` | `/api/applications/me` | Candidate | View submitted applications & status |
| `DELETE` | `/api/applications/:id` | Candidate | Withdraw an application |
| `GET / PATCH` | `/api/notifications` | Any auth | View notifications and mark as read |
| `GET / PUT` | `/api/recruiter/company` | Recruiter | Create or update company profile |
| `GET / POST / PUT / DELETE` | `/api/recruiter/jobs` | Recruiter | Manage job and internship listings |
| `GET` | `/api/recruiter/applicants` | Recruiter | View applicants, resumes & ATS scores |
| `PATCH` | `/api/recruiter/applications/:id` | Recruiter | Update status & notes (notifies candidate) |
| `GET` | `/api/admin/overview` | Admin | Platform counts and summary |
| `GET / PATCH` | `/api/admin/users` | Admin | Manage user roles and account status |
| `GET / PATCH` | `/api/admin/companies` | Admin | Verify or reject company profiles |
| `GET / DELETE` | `/api/admin/jobs` | Admin | Review and remove reported listings |
| `POST / GET` | `/api/resume/*` | Any auth | Upload resume, view ATS profile & history |

## Local Setup

1. Create a MySQL database (for example, `ai_resume_and_cv_analyzer`).
2. Set up the backend:
   ```bash
   cd Backend
   cp .env.example .env
   # Add your MySQL credentials, JWT_SECRET, and GEMINI_API_KEY in .env
   npm install
   npm run dev
   ```
3. Set up the frontend:
   ```bash
   cd Frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

## Demo Accounts

These sample accounts are seeded automatically on first startup:

| Role | Email | Password |
| :--- | :--- | :--- |
| Candidate | `candidate@resumeiq.demo` | `Candidate@123` |
| Recruiter | `recruiter@resumeiq.demo` | `Recruiter@123` |
| Admin | `admin@resumeiq.demo` | `Admin@123` |
