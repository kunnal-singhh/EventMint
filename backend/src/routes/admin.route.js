import express from "express";
import {
  adminLogin,
  getAdminOverview,
  toggleOrganizationStatus,
  moderateEvent,
} from "../controllers/admin.controller.js";
import { protectAdmin } from "../middleware/admin.middleware.js";
import { authLimiter } from "../middleware/rateLimiter.middleware.js";

const router = express.Router();

router.post("/login", authLimiter, adminLogin);
router.get("/overview", protectAdmin, getAdminOverview);
router.patch("/organizations/:id/status", protectAdmin, toggleOrganizationStatus);
router.patch("/events/:id/moderate", protectAdmin, moderateEvent);

export default router;
