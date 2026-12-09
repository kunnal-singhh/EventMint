import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";

export const getDashboardSummary = async (req, res) => {
  try {
    const orgId = req.org._id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [events, totalRegistrations, recentRegistrations] = await Promise.all([
      Event.find({ organization: orgId })
        .select("name slug category date startTime endTime mode venue status totalRegistrations maxRegistrations ticketCategories bannerUrl logoUrl isRegistrationOpen createdAt")
        .sort({ date: 1 })
        .lean(),
      Registration.countDocuments({ organization: orgId, status: "confirmed" }),
      Registration.find({ organization: orgId, status: "confirmed" })
        .populate("event", "name slug")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const upcomingEvents = [];
    const pastEvents = [];
    let activeEventsCount = 0;

    for (const ev of events) {
      const evDate = new Date(ev.date);
      if (ev.status !== "cancelled" && evDate >= startOfToday) {
        upcomingEvents.push(ev);
        if (ev.status === "published") {
          activeEventsCount += 1;
        }
      } else {
        pastEvents.push(ev);
      }
    }

    pastEvents.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.status(200).json({
      stats: {
        totalEvents: events.length,
        activeEvents: activeEventsCount,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    });
  } catch {
    res.status(500).json({ message: "Failed to load dashboard data" });
  }
};
