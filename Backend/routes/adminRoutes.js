import express from "express";
import { authenticateToken, requireRole } from "../middleware/authMiddleware.js";
import {
    getAdminOverview,
    getAdminUsers,
    updateAdminUser,
    getAdminCompanies,
    verifyAdminCompany,
    getAdminJobs,
    deleteAdminJob,
    clearJobReport
} from "../controllers/adminController.js";

const router = express.Router();

// All admin routes strictly protected by JWT + Admin-only RBAC on backend
router.use(authenticateToken, requireRole("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", getAdminUsers);
router.patch("/users/:id", updateAdminUser);

router.get("/companies", getAdminCompanies);
router.patch("/companies/:id/verify", verifyAdminCompany);

router.get("/jobs", getAdminJobs);
router.delete("/jobs/:id", deleteAdminJob);
router.patch("/jobs/:id/clear-report", clearJobReport);

export default router;
