import database from "../database.js";

// ==========================================
// ADMIN PLATFORM MANAGEMENT CONTROLLER
// ==========================================
export const getAdminOverview = async (req, res) => {
    try {
        const [[usersCount]] = await database.query("SELECT COUNT(*) AS total FROM users");
        const [[candidatesCount]] = await database.query("SELECT COUNT(*) AS total FROM users WHERE role = 'candidate'");
        const [[recruitersCount]] = await database.query("SELECT COUNT(*) AS total FROM users WHERE role = 'recruiter'");
        const [[companiesCount]] = await database.query("SELECT COUNT(*) AS total FROM companies");
        const [[jobsCount]] = await database.query("SELECT COUNT(*) AS total FROM portal_jobs");
        const [[reportedJobsCount]] = await database.query("SELECT COUNT(*) AS total FROM portal_jobs WHERE is_reported = 1");
        const [[appsCount]] = await database.query("SELECT COUNT(*) AS total FROM applications");
        const [[resumesCount]] = await database.query("SELECT COUNT(*) AS total FROM user_documents");

        return res.status(200).json({
            stats: {
                total_users: usersCount?.total || 0,
                candidates: candidatesCount?.total || 0,
                recruiters: recruitersCount?.total || 0,
                companies: companiesCount?.total || 0,
                portal_jobs: jobsCount?.total || 0,
                reported_jobs: reportedJobsCount?.total || 0,
                applications: appsCount?.total || 0,
                resumes_analyzed: resumesCount?.total || 0
            }
        });
    } catch (err) {
        console.error("Admin Overview Error:", err);
        return res.status(500).json({ error: "Server error while loading admin metrics." });
    }
};

export const getAdminUsers = async (req, res) => {
    try {
        const [users] = await database.query(
            "SELECT id, name, email, role, is_active, created_at FROM users ORDER BY id DESC"
        );
        return res.status(200).json({ users });
    } catch (err) {
        console.error("Admin Users Error:", err);
        return res.status(500).json({ error: "Server error while fetching users." });
    }
};

export const updateAdminUser = async (req, res) => {
    const targetId = Number(req.params.id);
    const { is_active, role } = req.body;

    if (!targetId) {
        return res.status(400).json({ error: "Invalid user ID." });
    }
    if (targetId === req.user.id && is_active === 0) {
        return res.status(400).json({ error: "You cannot suspend your own administrator account." });
    }

    try {
        if (typeof is_active !== "undefined") {
            await database.query("UPDATE users SET is_active = ? WHERE id = ?", [is_active ? 1 : 0, targetId]);
        }
        if (role && ["candidate", "recruiter", "admin"].includes(role)) {
            await database.query("UPDATE users SET role = ? WHERE id = ?", [role, targetId]);
        }

        return res.status(200).json({ message: "User account updated successfully." });
    } catch (err) {
        console.error("Admin Update User Error:", err);
        return res.status(500).json({ error: "Server error while updating user." });
    }
};

export const getAdminCompanies = async (req, res) => {
    try {
        const [companies] = await database.query(
            `SELECT c.*, u.name AS owner_name, u.email AS owner_email,
                (SELECT COUNT(*) FROM portal_jobs j WHERE j.company_id = c.id) AS jobs_count
             FROM companies c
             INNER JOIN users u ON c.owner_id = u.id
             ORDER BY c.id DESC`
        );
        return res.status(200).json({ companies });
    } catch (err) {
        console.error("Admin Companies Error:", err);
        return res.status(500).json({ error: "Server error while fetching companies." });
    }
};

export const verifyAdminCompany = async (req, res) => {
    const companyId = Number(req.params.id);
    const { verification_status } = req.body;

    if (!companyId || !["pending", "verified", "rejected"].includes(verification_status)) {
        return res.status(400).json({ error: "Invalid company ID or verification status." });
    }

    try {
        const [rows] = await database.query("SELECT id, owner_id, name FROM companies WHERE id = ?", [companyId]);
        if (rows.length === 0) {
            return res.status(404).json({ error: "Company not found." });
        }

        await database.query("UPDATE companies SET verification_status = ? WHERE id = ?", [
            verification_status,
            companyId
        ]);

        // Notify the company owner
        await database.query(
            `INSERT INTO notifications (user_id, title, message, type)
             VALUES (?, ?, ?, 'admin_update')`,
            [
                rows[0].owner_id,
                `Company Verification: ${verification_status.toUpperCase()}`,
                `Administrator updated verification status for ${rows[0].name} to '${verification_status}'.`
            ]
        );

        return res.status(200).json({ message: `Company marked as ${verification_status}.` });
    } catch (err) {
        console.error("Verify Company Error:", err);
        return res.status(500).json({ error: "Server error while verifying company." });
    }
};

export const getAdminJobs = async (req, res) => {
    try {
        const [jobs] = await database.query(
            `SELECT j.*, c.name AS company_name, u.name AS recruiter_name,
                (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count
             FROM portal_jobs j
             INNER JOIN companies c ON j.company_id = c.id
             INNER JOIN users u ON j.recruiter_id = u.id
             ORDER BY j.is_reported DESC, j.created_at DESC`
        );
        return res.status(200).json({ jobs });
    } catch (err) {
        console.error("Admin Jobs Error:", err);
        return res.status(500).json({ error: "Server error while fetching portal jobs." });
    }
};

export const deleteAdminJob = async (req, res) => {
    const jobId = Number(req.params.id);
    try {
        const [resDel] = await database.query("DELETE FROM portal_jobs WHERE id = ?", [jobId]);
        if (resDel.affectedRows === 0) {
            return res.status(404).json({ error: "Job listing not found." });
        }
        return res.status(200).json({ message: "Job listing removed by administrator." });
    } catch (err) {
        console.error("Admin Delete Job Error:", err);
        return res.status(500).json({ error: "Server error while deleting job." });
    }
};

export const clearJobReport = async (req, res) => {
    const jobId = Number(req.params.id);
    try {
        await database.query("UPDATE portal_jobs SET is_reported = 0, report_reason = '' WHERE id = ?", [jobId]);
        return res.status(200).json({ message: "Report flag cleared." });
    } catch (err) {
        return res.status(500).json({ error: "Server error while clearing report." });
    }
};
