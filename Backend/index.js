import dotenv from "dotenv";
dotenv.config();

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import database from "./database.js";
import authRoutes from "./routes/authRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import portalRoutes from "./routes/portalRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { initPortalSchemaAndSeed } from "./services/portalSchema.js";
import { startJobIndexerCron } from "./services/jobIndexer.js";
import { ensureDatabaseIndexes } from "./services/cacheService.js";
import { securityHeadersMiddleware } from "./middleware/securityMiddleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || process.env.SERVER_PORT || 4000;

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

// Middleware
app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (Postman, curl, health checks)
            if (!origin) return callback(null, true);
            const cleanOrigin = origin.replace(/\/+$/, "");
            const isAllowed =
                allowedOrigins.includes(cleanOrigin) ||
                /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin) ||
                /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(cleanOrigin) ||
                /^http:\/\/localhost:\d+$/.test(cleanOrigin);
            if (isAllowed) {
                return callback(null, true);
            }
            return callback(new Error(`CORS blocked origin: ${origin}`));
        },
        credentials: true
    })
);
app.use(securityHeadersMiddleware);
app.use(express.json());
app.use(cookieParser());

// Serve uploaded resume files securely from uploads/ (no personal fallback files exposed)
const uploadsDir = path.join(__dirname, "uploads");

app.get("/uploads/:filename", (req, res) => {
    const safeFileName = path.basename(req.params.filename);
    const requestedFilePath = path.join(uploadsDir, safeFileName);

    if (fs.existsSync(requestedFilePath)) {
        return res.sendFile(requestedFilePath);
    }

    return res.status(404).json({ error: "Uploaded document file not found on disk." });
});

// Mount API Routes
app.use("/api", authRoutes);
app.use("/api", portalRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/recruiter", recruiterRoutes);
app.use("/api/admin", adminRoutes);

// Health Check Route
app.get("/api/test", (req, res) => {
    res.json({
        status: "ok",
        message: "API server is running."
    });
});

// 404 Handler for unknown API routes
app.use("/api", (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized Error Handler (also catches Multer file-size/type errors as clean JSON!)
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "File too large. Maximum allowed size is 5MB." });
    }
    return res.status(err.status || 400).json({ error: err.message || "Unexpected server error." });
});

app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    await initPortalSchemaAndSeed();
    await ensureDatabaseIndexes();
    startJobIndexerCron();
});
