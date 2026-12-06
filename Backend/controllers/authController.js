import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import database from "../database.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCookieOptions = () => {
    const isProd = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax"
    };
};

const issueAuthCookie = (res, user) => {
    const token = jwt.sign(
        { id: user.id, name: user.name, email: user.email, role: user.role || "candidate" },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

    res.cookie("token", token, {
        ...getCookieOptions(),
        maxAge: 24 * 60 * 60 * 1000
    });

    return token;
};

export const register = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !name.trim() || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ error: "Please provide a valid email address." });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    // Security: public registration only permits 'candidate' or 'recruiter' (never self-escalate to 'admin')
    const safeRole = role === "recruiter" ? "recruiter" : "candidate";

    try {
        const [existingUsers] = await database.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
        if (existingUsers.length > 0) {
            return res.status(409).json({ error: "An account with this email already exists." });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [insertRes] = await database.query(
            "INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, 1)",
            [name.trim(), cleanEmail, hashedPassword, safeRole]
        );

        // Initialize empty candidate profile row for candidates
        if (safeRole === "candidate") {
            await database.query(
                "INSERT IGNORE INTO candidate_profiles (user_id, headline, experience_level) VALUES (?, ?, ?)",
                [insertRes.insertId, "Aspiring Software Developer", "Student / Fresher"]
            );
        }

        return res.status(201).json({
            message: `Registered successfully as ${safeRole}! Please sign in.`,
            user: { id: insertRes.insertId, name: name.trim(), email: cleanEmail, role: safeRole }
        });
    } catch (err) {
        console.error("Register Error:", err);
        return res.status(500).json({ error: "Server error during registration." });
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
    }

    try {
        const cleanEmail = email.trim().toLowerCase();
        const [users] = await database.query("SELECT * FROM users WHERE email = ?", [cleanEmail]);
        if (users.length === 0) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const user = users[0];
        if (!user.is_active) {
            return res.status(403).json({ error: "Your account has been suspended by an administrator." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const token = issueAuthCookie(res, user);

        return res.status(200).json({
            message: "Logged in successfully",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role || "candidate"
            }
        });
    } catch (err) {
        console.error("Login Error:", err);
        return res.status(500).json({ error: "Server error during login." });
    }
};

export const logout = (req, res) => {
    res.clearCookie("token", getCookieOptions());
    return res.status(200).json({ message: "Logged out successfully" });
};

export const getMe = (req, res) => {
    return res.status(200).json({
        user: {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role || "candidate"
        }
    });
};

export const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current password and new password are required." });
    }
    if (newPassword.length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters long." });
    }

    try {
        const [users] = await database.query("SELECT id, password FROM users WHERE id = ?", [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ error: "User not found." });
        }

        const isMatch = await bcrypt.compare(currentPassword, users[0].password);
        if (!isMatch) {
            return res.status(400).json({ error: "Current password is incorrect." });
        }

        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(newPassword, salt);
        await database.query("UPDATE users SET password = ? WHERE id = ?", [hashed, req.user.id]);

        return res.status(200).json({ message: "Password updated successfully!" });
    } catch (err) {
        console.error("Change Password Error:", err);
        return res.status(500).json({ error: "Server error while updating password." });
    }
};

// --- DEMO OAUTH 2.0 PROVIDER SIGN-IN (USES NON-PERSONAL DEMO CANDIDATE ACCOUNT) ---
export const oauthLogin = async (req, res) => {
    const { provider } = req.body;
    const validProviders = ["Google", "GitHub", "LinkedIn"];
    const chosenProvider =
        validProviders.find((p) => p.toLowerCase() === String(provider || "").toLowerCase()) || "Google";

    try {
        const demoEmail = "candidate@resumeiq.demo";
        const [users] = await database.query("SELECT * FROM users WHERE email = ? LIMIT 1", [demoEmail]);
        let user;

        if (users.length > 0) {
            user = users[0];
        } else {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash("Candidate@123", salt);
            const [insertRes] = await database.query(
                "INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, 'candidate', 1)",
                ["Aarav Mehta", demoEmail, hashedPassword]
            );
            user = { id: insertRes.insertId, name: "Aarav Mehta", email: demoEmail, role: "candidate" };
        }

        if (!user.is_active) {
            return res.status(403).json({ error: "Demo account is currently suspended." });
        }

        const token = issueAuthCookie(res, user);

        return res.status(200).json({
            message: `Authenticated via ${chosenProvider} OAuth 2.0`,
            provider: chosenProvider,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role || "candidate"
            }
        });
    } catch (err) {
        console.error("OAuth Error:", err);
        return res.status(500).json({ error: "Server error during OAuth authentication." });
    }
};
