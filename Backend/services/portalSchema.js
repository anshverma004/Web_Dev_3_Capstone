import bcrypt from "bcryptjs";
import database from "../database.js";

// Helper: safely add a column to an existing table if missing
const ensureColumnExists = async (tableName, columnName, alterSql) => {
    const [cols] = await database.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [tableName, columnName]
    );
    if (cols.length === 0) {
        await database.query(alterSql);
        console.log(`✅ [Portal Schema] Added column '${columnName}' to '${tableName}'`);
    }
};

export const initPortalSchemaAndSeed = async () => {
    try {
        // 1. Ensure core base tables exist (in case of fresh DB deployment)
        await database.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                email VARCHAR(180) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role ENUM('candidate', 'recruiter', 'admin') NOT NULL DEFAULT 'candidate',
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await ensureColumnExists(
            "users",
            "role",
            "ALTER TABLE users ADD COLUMN role ENUM('candidate', 'recruiter', 'admin') NOT NULL DEFAULT 'candidate' AFTER password"
        );
        await ensureColumnExists(
            "users",
            "is_active",
            "ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role"
        );
        await ensureColumnExists(
            "users",
            "created_at",
            "ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
        );

        await database.query(`
            CREATE TABLE IF NOT EXISTS user_documents (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_type VARCHAR(20) NOT NULL,
                file_size INT NOT NULL,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        await database.query(`
            CREATE TABLE IF NOT EXISTS ai_parsed_data (
                id INT AUTO_INCREMENT PRIMARY KEY,
                document_id INT NOT NULL,
                ats_score INT DEFAULT 0,
                summary TEXT,
                skills TEXT,
                education TEXT,
                experience TEXT,
                projects TEXT,
                certifications TEXT,
                FOREIGN KEY (document_id) REFERENCES user_documents(id) ON DELETE CASCADE
            )
        `);

        // 2. Candidate Editable Profile Table
        await database.query(`
            CREATE TABLE IF NOT EXISTS candidate_profiles (
                user_id INT PRIMARY KEY,
                headline VARCHAR(200) DEFAULT '',
                phone VARCHAR(40) DEFAULT '',
                location VARCHAR(150) DEFAULT '',
                bio TEXT,
                education TEXT,
                experience_level VARCHAR(80) DEFAULT 'Student / Fresher',
                skills_text TEXT,
                github_url VARCHAR(255) DEFAULT '',
                linkedin_url VARCHAR(255) DEFAULT '',
                portfolio_url VARCHAR(255) DEFAULT '',
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 3. Companies Table (Recruiter / Employer Profiles)
        await database.query(`
            CREATE TABLE IF NOT EXISTS companies (
                id INT AUTO_INCREMENT PRIMARY KEY,
                owner_id INT NOT NULL UNIQUE,
                name VARCHAR(200) NOT NULL,
                industry VARCHAR(120) DEFAULT 'Software & Technology',
                description TEXT,
                website VARCHAR(255) DEFAULT '',
                location VARCHAR(160) DEFAULT 'Remote / India',
                logo_url VARCHAR(500) DEFAULT '',
                verification_status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 4. Portal Jobs & Internships Table (Recruiter CRUD)
        await database.query(`
            CREATE TABLE IF NOT EXISTS portal_jobs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                company_id INT NOT NULL,
                recruiter_id INT NOT NULL,
                title VARCHAR(200) NOT NULL,
                description TEXT NOT NULL,
                job_type ENUM('Internship', 'Full-Time', 'Part-Time', 'Contract') NOT NULL DEFAULT 'Internship',
                work_mode ENUM('Remote', 'Hybrid', 'On-site') NOT NULL DEFAULT 'Remote',
                location VARCHAR(160) NOT NULL,
                stipend_salary VARCHAR(120) DEFAULT 'Competitive',
                skills_required TEXT NOT NULL,
                experience_required VARCHAR(100) DEFAULT '0-1 years',
                eligibility VARCHAR(255) DEFAULT 'Open to students and recent graduates',
                deadline DATE NULL,
                status ENUM('published', 'draft', 'closed') NOT NULL DEFAULT 'published',
                is_reported TINYINT(1) NOT NULL DEFAULT 0,
                report_reason VARCHAR(300) DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_portal_jobs_status (status, created_at DESC),
                INDEX idx_portal_jobs_recruiter (recruiter_id),
                FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
                FOREIGN KEY (recruiter_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 5. Job Applications Table (With Duplicate Application Prevention)
        await database.query(`
            CREATE TABLE IF NOT EXISTS applications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                job_id INT NOT NULL,
                candidate_id INT NOT NULL,
                document_id INT NULL,
                resume_url VARCHAR(500) DEFAULT '',
                ats_score_snapshot INT DEFAULT 0,
                cover_letter TEXT,
                status ENUM('applied', 'shortlisted', 'interview', 'rejected') NOT NULL DEFAULT 'applied',
                recruiter_notes TEXT,
                applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                UNIQUE KEY uniq_job_candidate (job_id, candidate_id),
                INDEX idx_apps_candidate (candidate_id, applied_at DESC),
                INDEX idx_apps_job (job_id, applied_at DESC),
                FOREIGN KEY (job_id) REFERENCES portal_jobs(id) ON DELETE CASCADE,
                FOREIGN KEY (candidate_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 6. Notifications Table
        await database.query(`
            CREATE TABLE IF NOT EXISTS notifications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                title VARCHAR(200) NOT NULL,
                message TEXT NOT NULL,
                type VARCHAR(50) DEFAULT 'status_update',
                is_read TINYINT(1) NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_notif_user (user_id, is_read, created_at DESC),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 7. Seed Realistic Non-Personal Demo Accounts & Sample Portal Data (Idempotent)
        await seedDemoAccountsAndJobs();
    } catch (err) {
        console.error("❌ [Portal Schema] Initialization Error:", err.message);
    }
};

const ensureDemoUser = async (name, email, plainPassword, role) => {
    const [existing] = await database.query("SELECT id, role FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
        if (existing[0].role !== role) {
            await database.query("UPDATE users SET role = ? WHERE id = ?", [role, existing[0].id]);
        }
        return existing[0].id;
    }
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(plainPassword, salt);
    const [res] = await database.query(
        "INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, 1)",
        [name, email, hashed, role]
    );
    return res.insertId;
};

const seedDemoAccountsAndJobs = async () => {
    // Realistic non-personal demo credentials for capstone evaluation
    await ensureDemoUser("Platform Admin", "admin@resumeiq.demo", "Admin@123", "admin");
    const recruiterId = await ensureDemoUser("Priya Sharma", "recruiter@resumeiq.demo", "Recruiter@123", "recruiter");
    const candidateId = await ensureDemoUser("Aarav Mehta", "candidate@resumeiq.demo", "Candidate@123", "candidate");

    // Seed Candidate Profile for demo candidate
    await database.query(
        `INSERT IGNORE INTO candidate_profiles
            (user_id, headline, phone, location, bio, education, experience_level, skills_text, github_url, linkedin_url, portfolio_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            candidateId,
            "Final-Year CS Student | Full-Stack & AI Developer",
            "+91 98765 00001",
            "Bengaluru, India",
            "Passionate software engineering student focused on React, Node.js, Python, and AI-powered web platforms.",
            "B.Tech in Computer Science & Engineering (2023 - 2027), CGPA 8.4/10",
            "Student / Fresher",
            "React, Node.js, Express, MySQL, Python, Tailwind CSS, Git, REST APIs",
            "https://github.com/aarav-demo",
            "https://linkedin.com/in/aarav-demo",
            "https://aarav-portfolio.demo"
        ]
    );

    // Seed Demo Company for demo recruiter
    let companyId;
    const [existingComp] = await database.query("SELECT id FROM companies WHERE owner_id = ?", [recruiterId]);
    if (existingComp.length > 0) {
        companyId = existingComp[0].id;
    } else {
        const [compRes] = await database.query(
            `INSERT INTO companies (owner_id, name, industry, description, website, location, verification_status)
             VALUES (?, ?, ?, ?, ?, ?, 'verified')`,
            [
                recruiterId,
                "NovaTech Cloud Systems",
                "Cloud & AI Software",
                "NovaTech builds scalable developer tools, cloud infrastructure, and applied AI products for global teams.",
                "https://novatech-cloud.demo",
                "Bengaluru / Remote, India"
            ]
        );
        companyId = compRes.insertId;
    }

    // Seed Demo Portal Jobs if table is empty
    const [[jobCount]] = await database.query("SELECT COUNT(*) AS total FROM portal_jobs");
    if ((jobCount?.total || 0) === 0) {
        const sampleJobs = [
            {
                title: "Full-Stack Web Developer Intern (React + Node.js)",
                description:
                    "Work directly with our product engineering team to build responsive React dashboards, RESTful Node.js APIs, and MySQL database queries. Great mentorship and PPO opportunity.",
                job_type: "Internship",
                work_mode: "Hybrid",
                location: "Bengaluru, India",
                stipend_salary: "₹25,000 / month",
                skills_required: "React, Node.js, Express, MySQL, Tailwind CSS, Git",
                experience_required: "0-1 years (Students welcome)",
                eligibility: "B.Tech / BCA / MCA students graduating in 2026-2029",
                deadline: "2027-03-31"
            },
            {
                title: "AI & Python Engineering Intern",
                description:
                    "Build LLM-powered document analysis pipelines, prompt evaluations, and backend microservices in Python and JavaScript.",
                job_type: "Internship",
                work_mode: "Remote",
                location: "Remote (India)",
                stipend_salary: "₹30,000 / month",
                skills_required: "Python, AI/ML, SQL, REST APIs, GitHub",
                experience_required: "Fresher / Internship",
                eligibility: "Strong foundation in Python and Data Structures",
                deadline: "2027-04-15"
            },
            {
                title: "Junior Frontend Engineer (React & Tailwind)",
                description:
                    "Own component architecture, accessibility, and interactive analytics views for our flagship SaaS platform.",
                job_type: "Full-Time",
                work_mode: "Remote",
                location: "Gurugram / Remote",
                stipend_salary: "₹8 - 12 LPA",
                skills_required: "React JS, JavaScript, HTML5, CSS3, Tailwind CSS, Figma",
                experience_required: "0-2 years",
                eligibility: "Portfolio of deployed React applications",
                deadline: "2027-05-01"
            },
            {
                title: "Backend Software Engineer (Node.js & SQL)",
                description:
                    "Design secure JWT authentication systems, optimize MySQL indexing, and maintain high-throughput Express APIs.",
                job_type: "Full-Time",
                work_mode: "On-site",
                location: "Delhi NCR, India",
                stipend_salary: "₹10 - 14 LPA",
                skills_required: "Node.js, Express, MySQL, JWT, REST APIs, System Design",
                experience_required: "1-2 years",
                eligibility: "B.Tech / B.E. in CS/IT or equivalent experience",
                deadline: "2027-05-20"
            }
        ];

        const insertedJobIds = [];
        for (const job of sampleJobs) {
            const [res] = await database.query(
                `INSERT INTO portal_jobs
                    (company_id, recruiter_id, title, description, job_type, work_mode, location, stipend_salary, skills_required, experience_required, eligibility, deadline, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
                [
                    companyId,
                    recruiterId,
                    job.title,
                    job.description,
                    job.job_type,
                    job.work_mode,
                    job.location,
                    job.stipend_salary,
                    job.skills_required,
                    job.experience_required,
                    job.eligibility,
                    job.deadline
                ]
            );
            insertedJobIds.push(res.insertId);
        }

        // Seed 1 sample application & notification for the demo candidate
        if (insertedJobIds[0]) {
            await database.query(
                `INSERT IGNORE INTO applications
                    (job_id, candidate_id, ats_score_snapshot, cover_letter, status, recruiter_notes)
                 VALUES (?, ?, 84, ?, 'shortlisted', ?)`,
                [
                    insertedJobIds[0],
                    candidateId,
                    "I have built full-stack applications with React, Node.js, and MySQL, and I would love to contribute to NovaTech's product engineering team.",
                    "Strong React + SQL portfolio. Shortlisted for technical screening."
                ]
            );

            await database.query(
                `INSERT INTO notifications (user_id, title, message, type, is_read)
                 VALUES (?, ?, ?, 'status_update', 0)`,
                [
                    candidateId,
                    "Application Shortlisted!",
                    "NovaTech Cloud Systems shortlisted your application for Full-Stack Web Developer Intern (React + Node.js)."
                ]
            );
        }

        console.log("✅ [Portal Schema] Seeded demo accounts (Admin, Recruiter, Candidate) and sample portal jobs.");
    }
};
