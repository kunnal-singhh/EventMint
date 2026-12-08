import express from "express";
import { register, login, refreshToken, logout, getMe } from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimiter.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";

const router = express.Router();

router.post("/register", authLimiter, uploadImage.single("logo"), register);
router.post("/login", authLimiter, login);
router.get("/refresh-token", refreshToken);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;
