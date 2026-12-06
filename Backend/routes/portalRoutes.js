import express from "express";
import { authenticateToken, requireRole, optionalAuth } from "../middleware/authMiddleware.js";
import {
    getMyProfile,
    updateMyProfile,
    getPortalJobs,
    getPortalJobById,
    reportPortalJob,
    applyToJob,
    getMyApplications,
    withdrawApplication,
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from "../controllers/portalController.js";

const router = express.Router();

// Candidate Profile & Settings
router.get("/profile", authenticateToken, getMyProfile);
router.put("/profile", authenticateToken, updateMyProfile);

// Public & Authenticated Portal Job Listings
router.get("/portal/jobs", optionalAuth, getPortalJobs);
router.get("/portal/jobs/:id", optionalAuth, getPortalJobById);
router.post("/portal/jobs/:id/report", authenticateToken, reportPortalJob);

// Candidate Application Workflow (RBAC: candidate only)
router.post("/applications", authenticateToken, requireRole("candidate"), applyToJob);
router.get("/applications/me", authenticateToken, requireRole("candidate"), getMyApplications);
router.delete("/applications/:id", authenticateToken, requireRole("candidate"), withdrawApplication);

// Notifications (all authenticated roles)
router.get("/notifications", authenticateToken, getMyNotifications);
router.patch("/notifications/read-all", authenticateToken, markAllNotificationsRead);
router.patch("/notifications/:id/read", authenticateToken, markNotificationRead);

export default router;
