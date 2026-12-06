// --- 1. PRODUCTION SECURITY HEADERS (HELMET-STANDARD WITH PDF IFRAME SUPPORT) ---
export const securityHeadersMiddleware = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    const allowedFrameOrigins = (process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174")
        .split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean)
        .join(" ");
    // Allow our React Frontend (local & production) to embed /uploads/*.pdf inside Split-Screen Studio iframe
    res.setHeader(
        "Content-Security-Policy",
        `frame-ancestors 'self' https://*.vercel.app https://*.netlify.app ${allowedFrameOrigins};`
    );
    next();
};

// --- 2. SLIDING-WINDOW IP RATE LIMITER (PROTECTS AUTH & GEMINI AI QUOTA) ---
export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, maxRequests = 60, label = "API" }) => {
    const requestsByIp = new Map();

    return (req, res, next) => {
        const ip = req.ip || req.socket?.remoteAddress || "127.0.0.1";
        const now = Date.now();
        const entry = requestsByIp.get(ip) || { count: 0, resetAt: now + windowMs };

        if (now > entry.resetAt) {
            entry.count = 0;
            entry.resetAt = now + windowMs;
        }

        entry.count++;
        requestsByIp.set(ip, entry);

        const remaining = Math.max(0, maxRequests - entry.count);
        res.setHeader("X-RateLimit-Limit", String(maxRequests));
        res.setHeader("X-RateLimit-Remaining", String(remaining));

        if (entry.count > maxRequests) {
            return res.status(429).json({
                error: `Too many ${label} requests from this IP. Please wait a few minutes before retrying.`
            });
        }

        next();
    };
};
