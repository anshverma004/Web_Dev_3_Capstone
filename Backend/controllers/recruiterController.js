import database from "../database.js";

// ==========================================
// 1. EMPLOYER / COMPANY PROFILE MANAGEMENT
// ==========================================
export const getMyCompany = async (req, res) => {
    try {
        const [rows] = await database.query("SELECT * FROM companies WHERE owner_id = ? LIMIT 1", [req.user.id]);
        return res.status(200).json({
            company: rows[0] || null
        });
    } catch (err) {
        console.error("Get My Company Error:", err);
        return res.status(500).json({ error: "Server error while loading company profile." });
    }
};

export const upsertMyCompany = async (req, res) => {
    const {
        name,
        industry = "Software & Technology",
        description = "",
        website = "",
        location = "India / Remote",
        logo_url = ""
    } = req.body;

    if (!name || name.trim().length < 2) {
        return res.status(400).json({ error: "Company name is required (at least 2 characters)." });
    }

    try {
        const [existing] = await database.query("SELECT id FROM companies WHERE owner_id = ? LIMIT 1", [req.user.id]);

        if (existing.length > 0) {
            await database.query(
                `UPDATE companies
                 SET name = ?, industry = ?, description = ?, website = ?, location = ?, logo_url = ?
                 WHERE owner_id = ?`,
                [
                    name.trim().slice(0, 200),
                    String(industry).trim().slice(0, 120),
                    String(description).trim(),
                    String(website).trim().slice(0, 255),
                    String(location).trim().slice(0, 160),
                    String(logo_url).trim().slice(0, 500),
                    req.user.id
                ]
            );
            const [updated] = await database.query("SELECT * FROM companies WHERE owner_id = ? LIMIT 1", [req.user.id]);
            return res.status(200).json({ message: "Company profile updated!", company: updated[0] });
        }

        const [insertRes] = await database.query(
            `INSERT INTO companies (owner_id, name, industry, description, website, location, logo_url, verification_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [
                req.user.id,
                name.trim().slice(0, 200),
                String(industry).trim().slice(0, 120),
                String(description).trim(),
                String(website).trim().slice(0, 255),
                String(location).trim().slice(0, 160),
                String(logo_url).trim().slice(0, 500)
            ]
        );

        const [created] = await database.query("SELECT * FROM companies WHERE id = ? LIMIT 1", [insertRes.insertId]);
        return res.status(201).json({ message: "Company profile created!", company: created[0] });
    } catch (err) {
        console.error("Upsert Company Error:", err);
        return res.status(500).json({ error: "Server error while saving company profile." });
    }
};

// ==========================================
// 2. RECRUITER JOB & INTERNSHIP CRUD
// ==========================================
export const getRecruiterJobs = async (req, res) => {
    try {
        const [jobs] = await database.query(
            `SELECT
                j.*,
                c.name AS company_name,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'shortlisted') AS shortlisted_count
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             WHERE j.recruiter_id = ?
             ORDER BY j.created_at DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            total: jobs.length,
            jobs
        });
    } catch (err) {
        console.error("Get Recruiter Jobs Error:", err);
        return res.status(500).json({ error: "Server error while fetching your job listings." });
    }
};

export const createRecruiterJob = async (req, res) => {
    const {
        title,
        description,
        job_type = "Internship",
        work_mode = "Remote",
        location,
        stipend_salary = "Competitive",
        skills_required,
        experience_required = "0-1 years",
        eligibility = "Open to students and recent graduates",
        deadline = null,
        status = "published"
    } = req.body;

    if (!title || !title.trim() || !description || !description.trim() || !location || !skills_required) {
        return res.status(400).json({
            error: "Title, description, location, and required skills are mandatory."
        });
    }

    const validTypes = ["Internship", "Full-Time", "Part-Time", "Contract"];
    const validModes = ["Remote", "Hybrid", "On-site"];
    const validStatuses = ["published", "draft", "closed"];

    const safeType = validTypes.includes(job_type) ? job_type : "Internship";
    const safeMode = validModes.includes(work_mode) ? work_mode : "Remote";
    const safeStatus = validStatuses.includes(status) ? status : "published";

    try {
        const [companies] = await database.query("SELECT id FROM companies WHERE owner_id = ? LIMIT 1", [req.user.id]);
        if (companies.length === 0) {
            return res.status(400).json({
                error: "Please create your Company Profile first before publishing a job listing."
            });
        }

        const [insertRes] = await database.query(
            `INSERT INTO portal_jobs
                (company_id, recruiter_id, title, description, job_type, work_mode, location, stipend_salary, skills_required, experience_required, eligibility, deadline, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                companies[0].id,
                req.user.id,
                title.trim().slice(0, 200),
                description.trim(),
                safeType,
                safeMode,
                location.trim().slice(0, 160),
                String(stipend_salary).trim().slice(0, 120),
                String(skills_required).trim(),
                String(experience_required).trim().slice(0, 100),
                String(eligibility).trim().slice(0, 255),
                deadline || null,
                safeStatus
            ]
        );

        const [created] = await database.query("SELECT * FROM portal_jobs WHERE id = ? LIMIT 1", [insertRes.insertId]);
        return res.status(201).json({
            message: "Job posting created successfully!",
            job: created[0]
        });
    } catch (err) {
        console.error("Create Recruiter Job Error:", err);
        return res.status(500).json({ error: "Server error while creating job posting." });
    }
};

export const updateRecruiterJob = async (req, res) => {
    const jobId = Number(req.params.id);
    if (!jobId) {
        return res.status(400).json({ error: "Invalid job ID." });
    }

    const {
        title,
        description,
        job_type,
        work_mode,
        location,
        stipend_salary,
        skills_required,
        experience_required,
        eligibility,
        deadline,
        status
    } = req.body;

    if (!title || !description || !location || !skills_required) {
        return res.status(400).json({ error: "Title, description, location, and required skills are mandatory." });
    }

    try {
        const [existing] = await database.query(
            "SELECT id, recruiter_id FROM portal_jobs WHERE id = ? LIMIT 1",
            [jobId]
        );
        if (existing.length === 0) {
            return res.status(404).json({ error: "Job posting not found." });
        }
        if (existing[0].recruiter_id !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ error: "Forbidden: You can only edit your own job postings." });
        }

        await database.query(
            `UPDATE portal_jobs
             SET title = ?, description = ?, job_type = ?, work_mode = ?, location = ?,
                 stipend_salary = ?, skills_required = ?, experience_required = ?, eligibility = ?,
                 deadline = ?, status = ?
             WHERE id = ?`,
            [
                title.trim().slice(0, 200),
                description.trim(),
                job_type || "Internship",
                work_mode || "Remote",
                location.trim().slice(0, 160),
                String(stipend_salary || "Competitive").trim().slice(0, 120),
                String(skills_required).trim(),
                String(experience_required || "0-1 years").trim().slice(0, 100),
                String(eligibility || "").trim().slice(0, 255),
                deadline || null,
                status || "published",
                jobId
            ]
        );

        const [updated] = await database.query("SELECT * FROM portal_jobs WHERE id = ? LIMIT 1", [jobId]);
        return res.status(200).json({ message: "Job posting updated successfully!", job: updated[0] });
    } catch (err) {
        console.error("Update Recruiter Job Error:", err);
        return res.status(500).json({ error: "Server error while updating job posting." });
    }
};

export const deleteRecruiterJob = async (req, res) => {
    const jobId = Number(req.params.id);
    if (!jobId) {
        return res.status(400).json({ error: "Invalid job ID." });
    }

    try {
        const [existing] = await database.query(
            "SELECT id, recruiter_id FROM portal_jobs WHERE id = ? LIMIT 1",
            [jobId]
        );
        if (existing.length === 0) {
            return res.status(404).json({ error: "Job posting not found." });
        }
        if (existing[0].recruiter_id !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ error: "Forbidden: You can only delete your own job postings." });
        }

        await database.query("DELETE FROM portal_jobs WHERE id = ?", [jobId]);
        return res.status(200).json({ message: "Job posting deleted successfully." });
    } catch (err) {
        console.error("Delete Recruiter Job Error:", err);
        return res.status(500).json({ error: "Server error while deleting job posting." });
    }
};

// ==========================================
// 3. RECRUITER APPLICANT MANAGEMENT + NOTIFICATIONS
// ==========================================
export const getRecruiterApplicants = async (req, res) => {
    const filterJobId = req.query.jobId ? Number(req.query.jobId) : null;

    try {
        const whereSql = filterJobId ? "j.recruiter_id = ? AND j.id = ?" : "j.recruiter_id = ?";
        const params = filterJobId ? [req.user.id, filterJobId] : [req.user.id];

        const [rows] = await database.query(
            `SELECT
                a.id,
                a.job_id,
                a.candidate_id,
                a.resume_url,
                a.ats_score_snapshot,
                a.cover_letter,
                a.status,
                a.recruiter_notes,
                a.applied_at,
                a.updated_at,
                j.title AS job_title,
                j.job_type,
                u.name AS candidate_name,
                u.email AS candidate_email,
                cp.headline AS candidate_headline,
                cp.location AS candidate_location,
                cp.education AS candidate_education,
                cp.skills_text AS candidate_skills,
                cp.github_url,
                cp.linkedin_url,
                cp.portfolio_url
             FROM applications a
             INNER JOIN portal_jobs j ON a.job_id = j.id
             INNER JOIN users u ON a.candidate_id = u.id
             LEFT JOIN candidate_profiles cp ON u.id = cp.user_id
             WHERE ${whereSql}
             ORDER BY a.applied_at DESC`,
            params
        );

        return res.status(200).json({
            total: rows.length,
            applicants: rows
        });
    } catch (err) {
        console.error("Get Recruiter Applicants Error:", err);
        return res.status(500).json({ error: "Server error while loading applicants." });
    }
};

export const updateApplicationStatus = async (req, res) => {
    const appId = Number(req.params.id);
    const { status, recruiter_notes = "" } = req.body;

    const validStatuses = ["applied", "shortlisted", "interview", "rejected"];
    if (!appId || !validStatuses.includes(status)) {
        return res.status(400).json({
            error: `Invalid application ID or status. Allowed statuses: ${validStatuses.join(", ")}.`
        });
    }

    try {
        const [rows] = await database.query(
            `SELECT a.id, a.candidate_id, j.recruiter_id, j.title AS job_title, c.name AS company_name
             FROM applications a
             INNER JOIN portal_jobs j ON a.job_id = j.id
             INNER JOIN companies c ON j.company_id = c.id
             WHERE a.id = ? LIMIT 1`,
            [appId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: "Application not found." });
        }

        const appRow = rows[0];
        if (appRow.recruiter_id !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ error: "Forbidden: You do not own this job posting." });
        }

        await database.query(
            "UPDATE applications SET status = ?, recruiter_notes = ? WHERE id = ?",
            [status, String(recruiter_notes).trim(), appId]
        );

        // Automatically notify candidate of the status change
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
        const noteSuffix = recruiter_notes.trim() ? ` Note from recruiter: "${recruiter_notes.trim()}"` : "";

        await database.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES (?, ?, ?, 'status_update')`,
            [
                appRow.candidate_id,
                `Application ${statusLabel}`,
                `${appRow.company_name} updated your application for ${appRow.job_title} to "${statusLabel}".${noteSuffix}`
            ]
        );

        return res.status(200).json({
            message: `Applicant status updated to '${statusLabel}' and candidate notified!`
        });
    } catch (err) {
        console.error("Update Application Status Error:", err);
        return res.status(500).json({ error: "Server error while updating applicant status." });
    }
};
