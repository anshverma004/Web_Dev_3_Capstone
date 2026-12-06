import express from "express";
import { register, login, logout, getMe, changePassword, oauthLogin } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/securityMiddleware.js";

const router = express.Router();

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 60,
    label: "Authentication"
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/oauth", authLimiter, oauthLogin);
router.post("/logout", logout);
router.get("/me", authenticateToken, getMe);
router.put("/auth/password", authenticateToken, changePassword);

export default router;
