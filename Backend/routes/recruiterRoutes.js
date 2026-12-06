import express from "express";
import { authenticateToken, requireRole } from "../middleware/authMiddleware.js";
import {
    getMyCompany,
    upsertMyCompany,
    getRecruiterJobs,
    createRecruiterJob,
    updateRecruiterJob,
    deleteRecruiterJob,
    getRecruiterApplicants,
    updateApplicationStatus
} from "../controllers/recruiterController.js";

const router = express.Router();

// All recruiter routes strictly protected by JWT + RBAC on backend
router.use(authenticateToken, requireRole("recruiter", "admin"));

router.get("/company", getMyCompany);
router.post("/company", upsertMyCompany);
router.put("/company", upsertMyCompany);

router.get("/jobs", getRecruiterJobs);
router.post("/jobs", createRecruiterJob);
router.put("/jobs/:id", updateRecruiterJob);
router.delete("/jobs/:id", deleteRecruiterJob);

router.get("/applicants", getRecruiterApplicants);
router.patch("/applications/:id", updateApplicationStatus);

export default router;
