import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import { buildParticipantsCsv } from "../utils/csvExport.js";

const buildParticipantFilter = (eventId, orgId, queryParams) => {
  const filter = { event: eventId, organization: orgId };
  const { search, ticketCategoryId, fromDate, toDate } = queryParams;

  if (search?.trim()) {
    const regex = { $regex: search.trim(), $options: "i" };
    filter.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
      { registrationId: regex },
    ];
  }

  if (ticketCategoryId && ticketCategoryId !== "all") {
    filter.ticketCategoryId = ticketCategoryId;
  }

  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) {
      const start = new Date(fromDate);
      start.setHours(0, 0, 0, 0);
      filter.createdAt.$gte = start;
    }
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  return filter;
};

export const getEventParticipants = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const filter = buildParticipantFilter(event._id, req.org._id, req.query);
    const participants = await Registration.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const ticketBreakdown = (event.ticketCategories || []).map((cat) => ({
      _id: cat._id,
      name: cat.name,
      capacity: cat.capacity,
      registeredCount: cat.registeredCount,
      remaining: Math.max(0, cat.capacity - cat.registeredCount),
    }));

    const totalCategoryCapacity = ticketBreakdown.reduce((sum, t) => sum + t.capacity, 0);
    const effectiveCap =
      event.maxRegistrations !== null && event.maxRegistrations !== undefined
        ? Math.min(event.maxRegistrations, totalCategoryCapacity)
        : totalCategoryCapacity;

    res.status(200).json({
      stats: {
        totalRegistrations: event.totalRegistrations || 0,
        effectiveCapacity: effectiveCap,
        seatsRemaining: Math.max(0, effectiveCap - (event.totalRegistrations || 0)),
        ticketBreakdown,
      },
      participants,
    });
  } catch {
    res.status(500).json({ message: "Failed to load participants" });
  }
};

export const exportEventParticipantsCsv = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const filter = buildParticipantFilter(event._id, req.org._id, req.query);
    const participants = await Registration.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const csv = buildParticipantsCsv(participants, event.formFields || []);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${event.slug}-participants.csv"`
    );
    res.status(200).send(csv);
  } catch {
    res.status(500).json({ message: "Failed to export CSV" });
  }
};

export const cancelRegistration = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).select("_id");

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const cancelled = await Registration.findOneAndUpdate(
      {
        _id: req.params.registrationId,
        event: event._id,
        organization: req.org._id,
        status: "confirmed",
      },
      { status: "cancelled" },
      { returnDocument: "after" }
    );

    if (!cancelled) {
      return res.status(404).json({ message: "Active registration not found" });
    }

    await Event.findOneAndUpdate(
      {
        _id: event._id,
        ticketCategories: {
          $elemMatch: {
            _id: cancelled.ticketCategoryId,
            registeredCount: { $gte: 1 },
          },
        },
        totalRegistrations: { $gte: 1 },
      },
      {
        $inc: {
          "ticketCategories.$.registeredCount": -1,
          totalRegistrations: -1,
        },
      }
    );

    res.status(200).json({ registration: cancelled });
  } catch {
    res.status(500).json({ message: "Failed to cancel registration" });
  }
};
