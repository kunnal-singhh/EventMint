import express from "express";
import {
  createEvent,
  getOrgEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  uploadEventAsset,
  updateLandingPage,
} from "../controllers/event.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { uploadImage } from "../middleware/upload.middleware.js";

const router = express.Router();

router.use(protect);

const eventMediaUpload = uploadImage.fields([
  { name: "banner", maxCount: 1 },
  { name: "logo", maxCount: 1 },
]);

router.post("/upload", uploadImage.single("image"), uploadEventAsset);
router.route("/").get(getOrgEvents).post(eventMediaUpload, createEvent);
router.route("/:id").get(getEventById).put(eventMediaUpload, updateEvent).delete(deleteEvent);
router.put("/:id/landing-page", updateLandingPage);

export default router;
