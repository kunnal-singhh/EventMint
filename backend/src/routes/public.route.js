import express from "express";
import {
  getPublicEventsList,
  getPublicEventBySlug,
  registerForEvent,
  getPublicRegistration,
} from "../controllers/public.controller.js";

const router = express.Router();

router.get("/events", getPublicEventsList);
router.get("/events/:slug", getPublicEventBySlug);
router.post("/events/:slug/register", registerForEvent);
router.get("/registrations/:registrationId", getPublicRegistration);

export default router;
