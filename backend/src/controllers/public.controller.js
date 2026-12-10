import crypto from "crypto";
import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import { validateAndNormalizeResponses } from "../utils/formValidator.js";
import { sendRegistrationConfirmationEmail } from "../utils/emailService.js";

const computeRegistrationAvailability = (event) => {
  const now = new Date();

  if (event.status === "cancelled") {
    return { canRegister: false, closedReason: "This event has been cancelled." };
  }
  if (event.status !== "published") {
    return { canRegister: false, closedReason: "This event is not accepting registrations." };
  }
  if (!event.isRegistrationOpen) {
    return { canRegister: false, closedReason: "Registrations are currently closed by the organizer." };
  }
  if (event.registrationStartDate && now < new Date(event.registrationStartDate)) {
    return {
      canRegister: false,
      closedReason: `Registrations open on ${new Date(event.registrationStartDate).toLocaleString()}.`,
    };
  }
  if (event.registrationEndDate && now > new Date(event.registrationEndDate)) {
    return { canRegister: false, closedReason: "Registration deadline has passed." };
  }
  if (
    event.maxRegistrations !== null &&
    event.maxRegistrations !== undefined &&
    event.totalRegistrations >= event.maxRegistrations
  ) {
    return { canRegister: false, closedReason: "Maximum event registration capacity reached." };
  }

  const hasAvailableTier = (event.ticketCategories || []).some(
    (cat) => cat.registeredCount < cat.capacity
  );
  if (!hasAvailableTier) {
    return { canRegister: false, closedReason: "All ticket categories are sold out." };
  }

  return { canRegister: true, closedReason: "" };
};

export const getPublicEventsList = async (req, res) => {
  try {
    const { search, category } = req.query;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const query = {
      status: "published",
      date: { $gte: startOfToday },
    };

    if (category && category !== "All") {
      query.category = category;
    }

    if (search?.trim()) {
      const regex = { $regex: search.trim(), $options: "i" };
      query.$or = [{ name: regex }, { category: regex }, { venue: regex }, { description: regex }];
    }

    const events = await Event.find(query)
      .populate("organization", "name logoUrl isActive")
      .select(
        "name slug description category date startTime endTime mode venue bannerUrl logoUrl totalRegistrations maxRegistrations ticketCategories organization"
      )
      .sort({ date: 1 })
      .lean();

    const activeEvents = events.filter((ev) => ev.organization?.isActive !== false);
    res.status(200).json({ events: activeEvents });
  } catch {
    res.status(500).json({ message: "Failed to load events" });
  }
};

export const getPublicEventBySlug = async (req, res) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const event = await Event.findOne({
      slug,
      status: { $in: ["published", "cancelled"] },
    })
      .populate("organization", "name logoUrl description isActive")
      .lean();

    if (!event || event.organization?.isActive === false) {
      return res.status(404).json({ message: "Event not found or not published yet" });
    }

    const availability = computeRegistrationAvailability(event);
    res.status(200).json({ event, availability });
  } catch {
    res.status(500).json({ message: "Failed to load event page" });
  }
};

export const registerForEvent = async (req, res) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const { ticketCategoryId, responses: submittedValues } = req.body;

    const event = await Event.findOne({ slug, status: "published" }).populate(
      "organization",
      "name isActive"
    );

    if (!event || event.organization?.isActive === false) {
      return res.status(404).json({ message: "Published event not found" });
    }

    const availability = computeRegistrationAvailability(event);
    if (!availability.canRegister) {
      return res.status(400).json({ message: availability.closedReason });
    }

    if (!ticketCategoryId) {
      return res.status(400).json({ message: "Please select a ticket category" });
    }

    const targetTicket = event.ticketCategories.id(ticketCategoryId);
    if (!targetTicket) {
      return res.status(400).json({ message: "Selected ticket category is invalid" });
    }
    if (targetTicket.registeredCount >= targetTicket.capacity) {
      return res.status(409).json({ message: `"${targetTicket.name}" is sold out` });
    }

    const validation = validateAndNormalizeResponses(
      event.formFields,
      submittedValues || {}
    );
    if (!validation.valid) {
      return res.status(400).json({
        message: Object.values(validation.errors)[0] || "Please check your registration details",
        fieldErrors: validation.errors,
      });
    }

    if (validation.participantEmail) {
      const duplicate = await Registration.exists({
        event: event._id,
        participantEmail: validation.participantEmail,
        status: "confirmed",
      });
      if (duplicate) {
        return res.status(409).json({
          message: "This email address is already registered for this event",
        });
      }
    }

    const atomicFilter = {
      _id: event._id,
      status: "published",
      isRegistrationOpen: true,
      ticketCategories: {
        $elemMatch: {
          _id: targetTicket._id,
          registeredCount: { $lt: targetTicket.capacity },
        },
      },
    };

    if (event.maxRegistrations !== null && event.maxRegistrations !== undefined) {
      atomicFilter.totalRegistrations = { $lt: event.maxRegistrations };
    }

    const reservedEvent = await Event.findOneAndUpdate(
      atomicFilter,
      {
        $inc: {
          "ticketCategories.$.registeredCount": 1,
          totalRegistrations: 1,
        },
      },
      { returnDocument: "after" }
    );

    if (!reservedEvent) {
      return res.status(409).json({
        message: "Seats are no longer available for this ticket category",
      });
    }

    const registrationId = `EM-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    let registration;
    try {
      registration = await Registration.create({
        registrationId,
        event: event._id,
        organization: event.organization._id || event.organization,
        ticketCategoryId: targetTicket._id,
        ticketCategoryName: targetTicket.name,
        participantName: validation.participantName,
        participantEmail: validation.participantEmail || "",
        participantPhone: validation.participantPhone,
        responses: validation.responses,
        status: "confirmed",
      });
    } catch (createErr) {
      await Event.findOneAndUpdate(
        { _id: event._id, "ticketCategories._id": targetTicket._id },
        {
          $inc: {
            "ticketCategories.$.registeredCount": -1,
            totalRegistrations: -1,
          },
        }
      );
      if (createErr?.code === 11000) {
        return res.status(409).json({
          message: "This email address is already registered for this event",
        });
      }
      throw createErr;
    }

    if (validation.participantEmail) {
      sendRegistrationConfirmationEmail({
        toEmail: validation.participantEmail,
        participantName: validation.participantName,
        registrationId: registration.registrationId,
        eventName: event.name,
        eventDate: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        venue: event.venue,
        ticketCategoryName: targetTicket.name,
        organizationName: event.organization?.name,
      }).catch(() => {});
    }

    res.status(201).json({
      message: "Registration confirmed",
      registration: {
        registrationId: registration.registrationId,
        ticketCategoryName: registration.ticketCategoryName,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        createdAt: registration.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to complete registration" });
  }
};

export const getPublicRegistration = async (req, res) => {
  try {
    const registration = await Registration.findOne({
      registrationId: req.params.registrationId,
    })
      .populate("event", "name slug date startTime endTime mode venue organizerDetails")
      .lean();

    if (!registration) {
      return res.status(404).json({ message: "Registration record not found" });
    }

    res.status(200).json({
      registration: {
        registrationId: registration.registrationId,
        ticketCategoryName: registration.ticketCategoryName,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        status: registration.status,
        createdAt: registration.createdAt,
        event: registration.event,
      },
    });
  } catch {
    res.status(500).json({ message: "Failed to load registration confirmation" });
  }
};
