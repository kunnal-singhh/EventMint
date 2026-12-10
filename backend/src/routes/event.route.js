import express from "express";
import {
  createEvent,
  getOrgEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  uploadEventAsset,
  updateLandingPage,
  updateFormFields,
  updateTicketsAndSettings,
  updateEventStatus,
} from "../controllers/event.controller.js";
import {
  getEventParticipants,
  exportEventParticipantsCsv,
  cancelRegistration,
} from "../controllers/registration.controller.js";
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
router.put("/:id/form-fields", updateFormFields);
router.put("/:id/tickets", updateTicketsAndSettings);
router.patch("/:id/status", updateEventStatus);
router.get("/:id/participants", getEventParticipants);
router.get("/:id/participants/export", exportEventParticipantsCsv);
router.patch("/:id/participants/:registrationId/cancel", cancelRegistration);

export default router;
