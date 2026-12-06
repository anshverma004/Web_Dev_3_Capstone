# ResumeIQ — Job & Internship Portal + AI Resume & CV Analyzer

A full-stack **Job & Internship Portal** supercharged with an **AI Resume & CV Analyzer** and **Real-Time 24-Hour External Job Intelligence Engine**. Built with React, Tailwind CSS, Node.js, Express, MySQL, and Google Gemini AI.

---

## Key Features

### 1. Secure Authentication & Role-Based Access Control (RBAC)
- **Three Distinct Roles:** `Candidate / Student`, `Employer / Recruiter`, and `Admin`.
- **Security:** `bcryptjs` password hashing, JWT stored in `httpOnly` cookies, backend `requireRole(...)` authorization middleware on all protected routes, sliding-window IP rate limiting, and security headers.
- **Account Management:** Register with role selection, login/logout, password change, and 1-click Demo OAuth login.

### 2. Candidate / Student Workspace
- **Public & Portal Job Discovery (`/jobs`):** Search and filter verified recruiter openings by keyword, job type (`Internship`, `Full-Time`, `Part-Time`, `Contract`), work mode (`Remote`, `Hybrid`, `On-site`), location, and skills, with pagination.
- **In-App Application Workflow:** Apply with a saved resume version + cover letter, automatic duplicate application prevention (`409 Conflict` + DB `UNIQUE` constraint), and report suspicious listings.
- **My Applications Tracker:** Track real-time status (`Applied`, `Shortlisted`, `Interview`, `Rejected`), view recruiter feedback notes, and withdraw applications with confirmation.
- **Profile & Notifications:** Edit personal headline, bio, education, skills, GitHub/LinkedIn/Portfolio links, and view unread application status notifications.
- **AI Resume Studio (Bonus Standout Feature):**
  - Upload PDF/DOCX resumes with live Server-Sent Events (SSE) progress streaming.
  - Gemini AI extracts 0–100 ATS score, actionable improvement checklist, skills, projects, education, experience, and certifications.
  - Split-screen embedded PDF viewer + version vault (`v1`, `v2`, `v3`) + 24-hour external job matcher (LinkedIn India, Internshala, Remotive) backed by a MySQL background cron indexer.

### 3. Employer / Recruiter Workspace
- **Company Profile Management:** Create and edit organization name, industry, description, website, and location, with Admin verification badges.
- **Full Job Posting CRUD:** Create, edit, publish/draft/close, and delete job/internship openings (with ownership checks and delete confirmation).
- **Applicant Pipeline:** Filter applicants per job, inspect candidate profiles, portfolio links, uploaded Resume PDFs, and **AI ATS Scores**, update status (`Shortlisted`, `Interview`, `Rejected`), and send recruiter notes that automatically trigger candidate notifications.

### 4. Admin Moderation Workspace
- **Platform Analytics:** Live counts for users by role, companies, jobs, reported listings, applications, and AI resumes analyzed.
- **User Governance:** Manage roles and suspend/reactivate accounts (with confirmation).
- **Company Verification:** Approve (`verified`) or `rejected` employer company profiles.
- **Job Moderation:** Inspect user-reported listings, dismiss flags, or permanently remove listings.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS 4 |
| **Backend** | Node.js, Express 5, Multer, `pdf-parse`, Mammoth, `@google/genai` |
| **Database** | MySQL (`mysql2/promise`) with relational foreign keys & composite indexes |
| **Authentication** | JWT (`jsonwebtoken`), HTTP-only cookies (`cookie-parser`), `bcryptjs` |

---

## Folder Structure

```text
AI_Resume_And_CV_Analyzer/
├── Backend/
│   ├── controllers/        # authController, portalController, recruiterController, adminController, resumeController
│   ├── middleware/         # authMiddleware (JWT + requireRole RBAC), securityMiddleware (Rate limiter + headers)
│   ├── routes/             # authRoutes, portalRoutes, recruiterRoutes, adminRoutes, resumeRoutes
│   ├── services/           # portalSchema (auto-schema & seed), jobIndexer, cacheService, aiQueue, storageService
│   ├── database.js         # MySQL connection pool
│   ├── index.js            # Express app entry point
│   └── .env.example        # Required environment variable names (no secrets)
├── Frontend/
│   ├── src/
│   │   ├── api/            # Centralized REST API client (resumeApi.js)
│   │   ├── components/     # AuthForm, Sidebar, PortalJobsTab, MyApplicationsTab, ProfileSettingsTab, ResumeStudioTab, JobMatcher, VersionsTab, AtsScoreGauge
│   │   ├── pages/          # LandingPage, Dashboard (Candidate), RecruiterDashboard, AdminDashboard
│   │   └── App.jsx         # Role-based router + Public routes + 404 Not Found
│   └── .env.example
├── .gitignore              # Excludes .env, node_modules, uploads/, and personal files
└── README.md
```

---

## Database Schema Overview (MySQL)

All tables are automatically created and indexed on server startup via `Backend/services/portalSchema.js` and `Backend/services/jobIndexer.js`:

1. **`users`**: `id`, `name`, `email (UNIQUE)`, `password (bcrypt)`, `role (candidate|recruiter|admin)`, `is_active`, `created_at`
2. **`candidate_profiles`**: `user_id (PK, FK)`, `headline`, `phone`, `location`, `bio`, `education`, `experience_level`, `skills_text`, `github_url`, `linkedin_url`, `portfolio_url`
3. **`companies`**: `id`, `owner_id (UNIQUE, FK)`, `name`, `industry`, `description`, `website`, `location`, `logo_url`, `verification_status (pending|verified|rejected)`
4. **`portal_jobs`**: `id`, `company_id (FK)`, `recruiter_id (FK)`, `title`, `description`, `job_type`, `work_mode`, `location`, `stipend_salary`, `skills_required`, `experience_required`, `eligibility`, `deadline`, `status (published|draft|closed)`, `is_reported`, `report_reason`
5. **`applications`**: `id`, `job_id (FK)`, `candidate_id (FK)`, `document_id`, `resume_url`, `ats_score_snapshot`, `cover_letter`, `status (applied|shortlisted|interview|rejected)`, `recruiter_notes`, `UNIQUE(job_id, candidate_id)`
6. **`notifications`**: `id`, `user_id (FK)`, `title`, `message`, `type`, `is_read`, `created_at`
7. **`user_documents`** & **`ai_parsed_data`**: Uploaded PDF/DOCX metadata and Gemini AI structured ATS profiles.
8. **`live_jobs`** & **`job_match_cache`**: Background-indexed `<24h` external job postings and cached AI matches.

---

## Key REST API Endpoints

| Method | Endpoint | Access / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | Public | Register as `candidate` or `recruiter` |
| `POST` | `/api/login` | Public | Authenticate and set HTTP-only JWT cookie |
| `POST` | `/api/logout` | Authenticated | Clear session cookie |
| `GET` | `/api/me` | Authenticated | Fetch current authenticated user & role |
| `PUT` | `/api/auth/password` | Authenticated | Change account password |
| `GET / PUT` | `/api/profile` | Authenticated | View / update candidate profile & portfolio links |
| `GET` | `/api/portal/jobs` | Public / Optional Auth | Search & filter published portal jobs with pagination |
| `GET` | `/api/portal/jobs/:id` | Public / Optional Auth | Fetch detailed job listing & company info |
| `POST` | `/api/portal/jobs/:id/report` | Authenticated | Report a listing to administrators |
| `POST` | `/api/applications` | `candidate` | Apply to a job (prevents duplicates, notifies recruiter) |
| `GET` | `/api/applications/me` | `candidate` | View submitted applications & recruiter notes |
| `DELETE` | `/api/applications/:id` | `candidate` | Withdraw an application |
| `GET / PATCH` | `/api/notifications` | Authenticated | View notifications & mark read |
| `GET / PUT` | `/api/recruiter/company` | `recruiter`, `admin` | View or create/update company profile |
| `GET / POST / PUT / DELETE` | `/api/recruiter/jobs` | `recruiter`, `admin` | Full CRUD for recruiter job & internship postings |
| `GET` | `/api/recruiter/applicants` | `recruiter`, `admin` | List applicants with resume PDF & AI ATS score |
| `PATCH` | `/api/recruiter/applications/:id` | `recruiter`, `admin` | Update applicant status & notes (notifies candidate) |
| `GET` | `/api/admin/overview` | `admin` | Platform-wide statistics |
| `GET / PATCH` | `/api/admin/users` | `admin` | List users, update roles, suspend/activate |
| `GET / PATCH` | `/api/admin/companies` | `admin` | Verify or reject company profiles |
| `GET / DELETE` | `/api/admin/jobs` | `admin` | Moderate & delete reported job listings |
| `POST` | `/api/resume/upload` | Authenticated | Upload PDF/DOCX resume for Gemini AI ATS parsing |
| `GET` | `/api/resume/profile` | Authenticated | Fetch parsed AI resume analysis & ATS checklist |
| `GET` | `/api/resume/jobs` | Authenticated | Match resume against indexed `<24h` external jobs |

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js v20+
- MySQL Server running locally (create an empty database named `ai_resume_and_cv_analyzer`)

### 2. Backend Setup
```bash
cd Backend
cp .env.example .env
# Fill in your MySQL credentials, JWT_SECRET, and GEMINI_API_KEY inside Backend/.env
npm install
npm start
```
The server starts on `http://localhost:4000`, automatically creates all tables, indexes, and seeds realistic demo accounts & sample jobs.

### 3. Frontend Setup
```bash
cd Frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Credentials (Auto-Seeded on First Run)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Candidate / Student** | `candidate@resumeiq.demo` | `Candidate@123` |
| **Employer / Recruiter** | `recruiter@resumeiq.demo` | `Recruiter@123` |
| **Platform Admin** | `admin@resumeiq.demo` | `Admin@123` |
