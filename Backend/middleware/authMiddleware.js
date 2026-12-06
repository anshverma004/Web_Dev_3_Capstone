import jwt from "jsonwebtoken";
import database from "../database.js";

const extractToken = (req) => {
    if (req.cookies?.token) return req.cookies.token;
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) return authHeader.slice(7).trim();
    return null;
};

export const authenticateToken = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ error: "Access denied. Please log in first." });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Fetch authoritative role and active status from DB so suspensions & role updates apply immediately
        const [rows] = await database.query(
            "SELECT id, name, email, role, is_active FROM users WHERE id = ? LIMIT 1",
            [decoded.id]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: "Account not found. Please log in again." });
        }

        const dbUser = rows[0];
        if (!dbUser.is_active) {
            return res.status(403).json({ error: "Your account has been suspended by an administrator." });
        }

        req.user = {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role || "candidate"
        };

        next();
    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired session. Please log in again." });
    }
};

// Role-Based Access Control (RBAC) Middleware — enforced on backend routes
export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: "Authentication required." });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: `Forbidden: This action requires role [${allowedRoles.join(" or ")}]. Your current role is '${req.user.role}'.`
            });
        }
        next();
    };
};

// Optional Auth Middleware (attaches req.user if logged in, otherwise proceeds anonymously)
export const optionalAuth = async (req, res, next) => {
    const token = extractToken(req);
    if (!token) return next();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [rows] = await database.query(
            "SELECT id, name, email, role, is_active FROM users WHERE id = ? LIMIT 1",
            [decoded.id]
        );
        if (rows.length > 0 && rows[0].is_active) {
            req.user = {
                id: rows[0].id,
                name: rows[0].name,
                email: rows[0].email,
                role: rows[0].role || "candidate"
            };
        }
    } catch {
        // Ignore invalid optional token
    }
    next();
};
