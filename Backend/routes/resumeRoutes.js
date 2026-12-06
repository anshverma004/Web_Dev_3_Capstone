import express from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/securityMiddleware.js";
// import { uploadMiddleware, processResume, getResumeProfile, getResumeHistory, matchRealTimeJobs } from "../controllers/resumeController.js";
import {
    uploadMiddleware,
    processResume,
    streamUploadProgress,
    getResumeProfile,
    getResumeHistory,
    matchRealTimeJobs
} from "../controllers/resumeController.js";

const router = express.Router();

const uploadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    label: "AI Resume Upload"
});

// The route chain: Security Check -> Rate Limiter -> Save File -> Run AI Queue Logic
router.post("/upload", authenticateToken, uploadLimiter, uploadMiddleware, processResume);

// Server-Sent Events (SSE) live progress stream for AI Queue
router.get("/stream", authenticateToken, streamUploadProgress);

// Fetch the logged-in user's latest (or selected) resume profile (1-2ms In-Memory Cache)
router.get("/profile", authenticateToken, getResumeProfile);

// Fetch the logged-in user's upload version history
router.get("/history", authenticateToken, getResumeHistory);

// Search pre-indexed real-time jobs across platforms, sort by posting date, and match against resume
router.get("/jobs", authenticateToken, matchRealTimeJobs);

export default router;
