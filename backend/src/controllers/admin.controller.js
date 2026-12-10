import jwt from "jsonwebtoken";
import Organization from "../models/organization.model.js";
import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";

export const adminLogin = async (req, res) => {
  const { email, password } = req.body;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return res.status(500).json({ message: "Admin credentials are not configured on the server" });
  }

  if (
    !email?.trim() ||
    !password ||
    email.trim().toLowerCase() !== adminEmail.trim().toLowerCase() ||
    password !== adminPassword
  ) {
    return res.status(401).json({ message: "Invalid admin credentials" });
  }

  const token = jwt.sign(
    { role: "admin", email: adminEmail.trim().toLowerCase() },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );

  res.status(200).json({
    adminToken: token,
    admin: { email: adminEmail.trim().toLowerCase() },
  });
};

export const getAdminOverview = async (_req, res) => {
  try {
    const [organizations, events, totalRegistrations] = await Promise.all([
      Organization.find().select("-password").sort({ createdAt: -1 }).lean(),
      Event.find()
        .populate("organization", "name email isActive")
        .select("name slug category date status totalRegistrations organization takedownReason createdAt")
        .sort({ createdAt: -1 })
        .lean(),
      Registration.countDocuments({ status: "confirmed" }),
    ]);

    const eventCountByOrg = new Map();
    const regCountByOrg = new Map();

    for (const ev of events) {
      const orgId = String(ev.organization?._id || ev.organization);
      eventCountByOrg.set(orgId, (eventCountByOrg.get(orgId) || 0) + 1);
      regCountByOrg.set(orgId, (regCountByOrg.get(orgId) || 0) + (ev.totalRegistrations || 0));
    }

    const enrichedOrgs = organizations.map((org) => ({
      ...org,
      eventCount: eventCountByOrg.get(String(org._id)) || 0,
      registrationCount: regCountByOrg.get(String(org._id)) || 0,
    }));

    res.status(200).json({
      stats: {
        totalOrganizations: organizations.length,
        activeOrganizations: organizations.filter((o) => o.isActive !== false).length,
        totalEvents: events.length,
        publishedEvents: events.filter((e) => e.status === "published").length,
        totalRegistrations,
      },
      organizations: enrichedOrgs,
      events,
    });
  } catch {
    res.status(500).json({ message: "Failed to load platform overview" });
  }
};

export const toggleOrganizationStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ message: "isActive boolean is required" });
    }

    const org = await Organization.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { returnDocument: "after" }
    ).select("-password");

    if (!org) {
      return res.status(404).json({ message: "Organization not found" });
    }

    res.status(200).json({ organization: org });
  } catch {
    res.status(500).json({ message: "Failed to update organization status" });
  }
};

export const moderateEvent = async (req, res) => {
  try {
    const { action, reason } = req.body;
    if (!["take_down", "restore"].includes(action)) {
      return res.status(400).json({ message: "Action must be 'take_down' or 'restore'" });
    }

    const update =
      action === "take_down"
        ? {
            status: "taken_down",
            takedownReason: reason?.trim() || "Removed by platform administrator",
          }
        : {
            status: "draft",
            takedownReason: "",
          };

    const event = await Event.findByIdAndUpdate(req.params.id, update, { returnDocument: "after" })
      .populate("organization", "name email isActive")
      .select("name slug category date status totalRegistrations organization takedownReason createdAt");

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.status(200).json({ event });
  } catch {
    res.status(500).json({ message: "Failed to moderate event" });
  }
};
