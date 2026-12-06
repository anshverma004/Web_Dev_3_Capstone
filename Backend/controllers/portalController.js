import database from "../database.js";
import { resolveStorageMetadata } from "../services/storageService.js";

// ==========================================
// 1. CANDIDATE EDITABLE PROFILE & SETTINGS
// ==========================================
export const getMyProfile = async (req, res) => {
    try {
        const [users] = await database.query(
            "SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1",
            [req.user.id]
        );
        if (users.length === 0) {
            return res.status(404).json({ error: "User not found." });
        }

        const [profiles] = await database.query(
            "SELECT * FROM candidate_profiles WHERE user_id = ? LIMIT 1",
            [req.user.id]
        );

        const [latestDocs] = await database.query(
            `SELECT d.id AS document_id, d.file_name, d.file_path, a.ats_score
             FROM user_documents d
             LEFT JOIN ai_parsed_data a ON d.id = a.document_id
             WHERE d.user_id = ?
             ORDER BY d.id DESC
             LIMIT 1`,
            [req.user.id]
        );

        const doc = latestDocs[0] || null;
        const resumeUrl = doc
            ? resolveStorageMetadata(doc.file_name, doc.file_path || `uploads/${doc.file_name}`).file_url
            : "";

        return res.status(200).json({
            user: users[0],
            profile: profiles[0] || {
                user_id: req.user.id,
                headline: "",
                phone: "",
                location: "",
                bio: "",
                education: "",
                experience_level: "Student / Fresher",
                skills_text: "",
                github_url: "",
                linkedin_url: "",
                portfolio_url: ""
            },
            latest_resume: doc
                ? {
                      document_id: doc.document_id,
                      file_name: doc.file_name,
                      file_url: resumeUrl,
                      ats_score: doc.ats_score || 0
                  }
                : null
        });
    } catch (err) {
        console.error("Get My Profile Error:", err);
        return res.status(500).json({ error: "Server error while loading profile." });
    }
};

export const updateMyProfile = async (req, res) => {
    const {
        name,
        headline = "",
        phone = "",
        location = "",
        bio = "",
        education = "",
        experience_level = "Student / Fresher",
        skills_text = "",
        github_url = "",
        linkedin_url = "",
        portfolio_url = ""
    } = req.body;

    try {
        if (name && name.trim().length >= 2) {
            await database.query("UPDATE users SET name = ? WHERE id = ?", [name.trim(), req.user.id]);
        }

        await database.query(
            `INSERT INTO candidate_profiles
                (user_id, headline, phone, location, bio, education, experience_level, skills_text, github_url, linkedin_url, portfolio_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                headline = VALUES(headline),
                phone = VALUES(phone),
                location = VALUES(location),
                bio = VALUES(bio),
                education = VALUES(education),
                experience_level = VALUES(experience_level),
                skills_text = VALUES(skills_text),
                github_url = VALUES(github_url),
                linkedin_url = VALUES(linkedin_url),
                portfolio_url = VALUES(portfolio_url)`,
            [
                req.user.id,
                String(headline).trim().slice(0, 200),
                String(phone).trim().slice(0, 40),
                String(location).trim().slice(0, 150),
                String(bio).trim(),
                String(education).trim(),
                String(experience_level).trim().slice(0, 80),
                String(skills_text).trim(),
                String(github_url).trim().slice(0, 255),
                String(linkedin_url).trim().slice(0, 255),
                String(portfolio_url).trim().slice(0, 255)
            ]
        );

        return res.status(200).json({ message: "Profile updated successfully!" });
    } catch (err) {
        console.error("Update My Profile Error:", err);
        return res.status(500).json({ error: "Server error while updating profile." });
    }
};

// ==========================================
// 2. PUBLIC & CANDIDATE PORTAL JOB LISTINGS
// ==========================================
export const getPortalJobs = async (req, res) => {
    const {
        keyword = "",
        jobType = "",
        workMode = "",
        location = "",
        skill = "",
        experience = "",
        page = 1,
        limit = 12
    } = req.query;

    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
    const safePage = Math.max(1, Number(page) || 1);
    const offset = (safePage - 1) * safeLimit;

    try {
        const whereClauses = ["j.status = 'published'"];
        const params = [];

        if (keyword.trim()) {
            const kw = `%${keyword.trim()}%`;
            whereClauses.push("(j.title LIKE ? OR j.description LIKE ? OR j.skills_required LIKE ? OR c.name LIKE ?)");
            params.push(kw, kw, kw, kw);
        }
        if (jobType && jobType !== "All") {
            whereClauses.push("j.job_type = ?");
            params.push(jobType);
        }
        if (workMode && workMode !== "All") {
            whereClauses.push("j.work_mode = ?");
            params.push(workMode);
        }
        if (location.trim()) {
            whereClauses.push("j.location LIKE ?");
            params.push(`%${location.trim()}%`);
        }
        if (skill.trim()) {
            whereClauses.push("j.skills_required LIKE ?");
            params.push(`%${skill.trim()}%`);
        }
        if (experience.trim()) {
            whereClauses.push("j.experience_required LIKE ?");
            params.push(`%${experience.trim()}%`);
        }

        const whereSql = whereClauses.join(" AND ");

        const [[countRow]] = await database.query(
            `SELECT COUNT(*) AS total
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             WHERE ${whereSql}`,
            params
        );

        const [jobs] = await database.query(
            `SELECT
                j.*,
                c.name AS company_name,
                c.industry AS company_industry,
                c.website AS company_website,
                c.logo_url AS company_logo,
                c.verification_status AS company_verified,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             WHERE ${whereSql}
             ORDER BY j.created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, safeLimit, offset]
        );

        // Mark which jobs the logged-in candidate has already applied to
        let appliedJobIds = new Set();
        if (req.user && req.user.role === "candidate") {
            const [myApps] = await database.query(
                "SELECT job_id FROM applications WHERE candidate_id = ?",
                [req.user.id]
            );
            appliedJobIds = new Set(myApps.map((a) => a.job_id));
        }

        const enriched = jobs.map((job) => ({
            ...job,
            skills_array: (job.skills_required || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            has_applied: appliedJobIds.has(job.id)
        }));

        return res.status(200).json({
            total: countRow?.total || 0,
            page: safePage,
            limit: safeLimit,
            total_pages: Math.ceil((countRow?.total || 0) / safeLimit) || 1,
            jobs: enriched
        });
    } catch (err) {
        console.error("Get Portal Jobs Error:", err);
        return res.status(500).json({ error: "Server error while fetching job listings." });
    }
};

export const getPortalJobById = async (req, res) => {
    const jobId = Number(req.params.id);
    if (!jobId) {
        return res.status(400).json({ error: "Invalid job ID." });
    }

    try {
        const [rows] = await database.query(
            `SELECT
                j.*,
                c.name AS company_name,
                c.industry AS company_industry,
                c.description AS company_description,
                c.website AS company_website,
                c.location AS company_location,
                c.logo_url AS company_logo,
                c.verification_status AS company_verified,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             WHERE j.id = ?
             LIMIT 1`,
            [jobId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: "Job listing not found." });
        }

        let hasApplied = false;
        if (req.user && req.user.role === "candidate") {
            const [appRows] = await database.query(
                "SELECT id FROM applications WHERE job_id = ? AND candidate_id = ? LIMIT 1",
                [jobId, req.user.id]
            );
            hasApplied = appRows.length > 0;
        }

        const job = rows[0];
        return res.status(200).json({
            job: {
                ...job,
                skills_array: (job.skills_required || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                has_applied: hasApplied
            }
        });
    } catch (err) {
        console.error("Get Portal Job Detail Error:", err);
        return res.status(500).json({ error: "Server error while fetching job details." });
    }
};

export const reportPortalJob = async (req, res) => {
    const jobId = Number(req.params.id);
    const { reason } = req.body;

    if (!jobId) {
        return res.status(400).json({ error: "Invalid job ID." });
    }
    if (!reason || reason.trim().length < 5) {
        return res.status(400).json({ error: "Please provide a brief reason (at least 5 characters)." });
    }

    try {
        const [result] = await database.query(
            "UPDATE portal_jobs SET is_reported = 1, report_reason = ? WHERE id = ?",
            [reason.trim().slice(0, 290), jobId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Job listing not found." });
        }

        return res.status(200).json({ message: "Listing reported to platform administrators for review." });
    } catch (err) {
        console.error("Report Job Error:", err);
        return res.status(500).json({ error: "Server error while reporting listing." });
    }
};

// ==========================================
// 3. CANDIDATE APPLICATIONS WORKFLOW
// ==========================================
export const applyToJob = async (req, res) => {
    const { jobId, coverLetter = "", documentId = null } = req.body;
    const candidateId = req.user.id;

    if (!jobId) {
        return res.status(400).json({ error: "Job ID is required to apply." });
    }

    try {
        // 1. Verify job exists and is open
        const [jobs] = await database.query(
            `SELECT j.id, j.title, j.recruiter_id, j.status, c.name AS company_name
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             WHERE j.id = ? LIMIT 1`,
            [Number(jobId)]
        );
        if (jobs.length === 0) {
            return res.status(404).json({ error: "Job listing not found." });
        }
        const job = jobs[0];
        if (job.status !== "published") {
            return res.status(400).json({ error: "This job is no longer accepting applications." });
        }

        // 2. Prevent duplicate applications explicitly
        const [existingApp] = await database.query(
            "SELECT id FROM applications WHERE job_id = ? AND candidate_id = ? LIMIT 1",
            [job.id, candidateId]
        );
        if (existingApp.length > 0) {
            return res.status(409).json({ error: "You have already applied to this position." });
        }

        // 3. Attach selected or latest uploaded resume snapshot + AI ATS score
        let docRow = null;
        if (documentId) {
            const [docs] = await database.query(
                `SELECT d.id, d.file_name, d.file_path, a.ats_score
                 FROM user_documents d
                 LEFT JOIN ai_parsed_data a ON d.id = a.document_id
                 WHERE d.id = ? AND d.user_id = ? LIMIT 1`,
                [Number(documentId), candidateId]
            );
            docRow = docs[0] || null;
        } else {
            const [docs] = await database.query(
                `SELECT d.id, d.file_name, d.file_path, a.ats_score
                 FROM user_documents d
                 LEFT JOIN ai_parsed_data a ON d.id = a.document_id
                 WHERE d.user_id = ? ORDER BY d.id DESC LIMIT 1`,
                [candidateId]
            );
            docRow = docs[0] || null;
        }

        const resumeUrl = docRow
            ? resolveStorageMetadata(docRow.file_name, docRow.file_path || `uploads/${docRow.file_name}`).file_url
            : "";
        const atsSnapshot = docRow?.ats_score || 0;

        // 4. Insert application
        const [insertRes] = await database.query(
            `INSERT INTO applications
                (job_id, candidate_id, document_id, resume_url, ats_score_snapshot, cover_letter, status)
             VALUES (?, ?, ?, ?, ?, ?, 'applied')`,
            [
                job.id,
                candidateId,
                docRow ? docRow.id : null,
                resumeUrl,
                atsSnapshot,
                String(coverLetter).trim()
            ]
        );

        // 5. Notify the recruiter about the new applicant
        await database.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES (?, ?, ?, 'new_applicant')`,
            [
                job.recruiter_id,
                "New Candidate Application",
                `${req.user.name} applied for ${job.title}${atsSnapshot ? ` (AI ATS Score: ${atsSnapshot}/100)` : ""}.`
            ]
        );

        return res.status(201).json({
            message: `Successfully applied to ${job.title} at ${job.company_name}!`,
            application_id: insertRes.insertId
        });
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ error: "You have already applied to this position." });
        }
        console.error("Apply To Job Error:", err);
        return res.status(500).json({ error: "Server error while submitting application." });
    }
};

export const getMyApplications = async (req, res) => {
    try {
        const [rows] = await database.query(
            `SELECT
                a.id,
                a.job_id,
                a.resume_url,
                a.ats_score_snapshot,
                a.cover_letter,
                a.status,
                a.recruiter_notes,
                a.applied_at,
                a.updated_at,
                j.title AS job_title,
                j.job_type,
                j.work_mode,
                j.location,
                j.stipend_salary,
                c.name AS company_name,
                c.website AS company_website
             FROM applications a
             INNER JOIN portal_jobs j ON a.job_id = j.id
             INNER JOIN companies c ON j.company_id = c.id
             WHERE a.candidate_id = ?
             ORDER BY a.applied_at DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            total: rows.length,
            applications: rows
        });
    } catch (err) {
        console.error("Get My Applications Error:", err);
        return res.status(500).json({ error: "Server error while fetching your applications." });
    }
};

export const withdrawApplication = async (req, res) => {
    const appId = Number(req.params.id);
    if (!appId) {
        return res.status(400).json({ error: "Invalid application ID." });
    }

    try {
        const [result] = await database.query(
            "DELETE FROM applications WHERE id = ? AND candidate_id = ?",
            [appId, req.user.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Application not found or unauthorized." });
        }
        return res.status(200).json({ message: "Application withdrawn successfully." });
    } catch (err) {
        console.error("Withdraw Application Error:", err);
        return res.status(500).json({ error: "Server error while withdrawing application." });
    }
};

// ==========================================
// 4. NOTIFICATIONS
// ==========================================
export const getMyNotifications = async (req, res) => {
    try {
        const [rows] = await database.query(
            "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30",
            [req.user.id]
        );
        const unreadCount = rows.filter((n) => !n.is_read).length;

        return res.status(200).json({
            unread_count: unreadCount,
            notifications: rows
        });
    } catch (err) {
        console.error("Get Notifications Error:", err);
        return res.status(500).json({ error: "Server error while loading notifications." });
    }
};

export const markNotificationRead = async (req, res) => {
    const notifId = Number(req.params.id);
    try {
        await database.query(
            "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
            [notifId, req.user.id]
        );
        return res.status(200).json({ message: "Notification marked as read." });
    } catch (err) {
        return res.status(500).json({ error: "Server error while updating notification." });
    }
};

export const markAllNotificationsRead = async (req, res) => {
    try {
        await database.query("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [req.user.id]);
        return res.status(200).json({ message: "All notifications marked as read." });
    } catch (err) {
        return res.status(500).json({ error: "Server error while updating notifications." });
    }
};
