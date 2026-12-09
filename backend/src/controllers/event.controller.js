import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import { generateUniqueSlug } from "../utils/slugify.js";
import { getUploadedFileUrl } from "../middleware/upload.middleware.js";

const parseJsonField = (val, fallback = {}) => {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const buildStarterLandingPage = ({ name, description, date, startTime, endTime, mode, venue, bannerUrl, contactInfo }) => ({
  theme: {
    template: "classic",
    primaryColor: "#047857",
    backgroundColor: "#fafaf9",
    fontFamily: "sans",
  },
  hero: {
    heading: name,
    subheading: `${new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })} · ${startTime} - ${endTime}`,
    bannerUrl: bannerUrl || "",
    highlights: [],
  },
  sections: [
    {
      id: "sec-about",
      type: "about",
      title: "About the Event",
      enabled: true,
      order: 0,
      data: { content: description },
    },
    {
      id: "sec-schedule",
      type: "schedule",
      title: "Event Schedule",
      enabled: true,
      order: 1,
      data: {
        items: [
          {
            time: startTime,
            title: "Opening & Check-in",
            description: "Doors open and participant registration check-in.",
          },
        ],
      },
    },
    {
      id: "sec-venue",
      type: "venue",
      title: mode === "online" ? "How to Join" : "Venue Details",
      enabled: true,
      order: 2,
      data: {
        mode,
        address: venue,
        notes: mode === "online" ? "Joining link will be shared with registered attendees." : "",
      },
    },
    {
      id: "sec-contact",
      type: "contact",
      title: "Contact Information",
      enabled: true,
      order: 3,
      data: {
        email: contactInfo?.email || "",
        phone: contactInfo?.phone || "",
        note: "",
      },
    },
  ],
});

const buildStarterFormFields = () => [
  {
    fieldId: "full_name",
    label: "Full Name",
    type: "short_text",
    required: true,
    placeholder: "Enter your full name",
    options: [],
  },
  {
    fieldId: "email",
    label: "Email Address",
    type: "email",
    required: true,
    placeholder: "you@example.com",
    options: [],
  },
  {
    fieldId: "phone",
    label: "Phone Number",
    type: "phone",
    required: true,
    placeholder: "+91 98765 43210",
    options: [],
  },
];

export const createEvent = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      date,
      startTime,
      endTime,
      mode,
      venue,
      organizerDetails,
      bannerUrl,
      logoUrl,
    } = req.body;

    if (!name?.trim() || !description?.trim() || !category?.trim() || !date || !startTime || !endTime || !venue?.trim()) {
      return res.status(400).json({ message: "Please complete all required event fields" });
    }

    const parsedContact = parseJsonField(req.body.contactInfo, {
      email: req.body.contactEmail || req.org.email,
      phone: req.body.contactPhone || req.org.phone,
    });

    const resolvedBannerUrl = req.files?.banner?.[0]
      ? getUploadedFileUrl(req.files.banner[0])
      : (bannerUrl?.trim() || "");
    const resolvedLogoUrl = req.files?.logo?.[0]
      ? getUploadedFileUrl(req.files.logo[0])
      : (logoUrl?.trim() || "");

    const slug = await generateUniqueSlug(Event, name);

    const event = await Event.create({
      organization: req.org._id,
      name: name.trim(),
      slug,
      description: description.trim(),
      category: category.trim(),
      date: new Date(date),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      mode: mode === "online" ? "online" : "offline",
      venue: venue.trim(),
      organizerDetails: organizerDetails?.trim() || req.org.name,
      contactInfo: {
        email: parsedContact.email?.trim() || req.org.email,
        phone: parsedContact.phone?.trim() || req.org.phone,
      },
      bannerUrl: resolvedBannerUrl,
      logoUrl: resolvedLogoUrl,
      landingPage: buildStarterLandingPage({
        name: name.trim(),
        description: description.trim(),
        date,
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        mode: mode === "online" ? "online" : "offline",
        venue: venue.trim(),
        bannerUrl: resolvedBannerUrl,
        contactInfo: parsedContact,
      }),
      formFields: buildStarterFormFields(),
      ticketCategories: [
        {
          name: "General Admission",
          description: "Standard free entry pass",
          capacity: 100,
          registeredCount: 0,
        },
      ],
    });

    res.status(201).json({ event });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstErr = Object.values(error.errors)[0]?.message || "Invalid event details";
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: "Failed to create event" });
  }
};

export const getOrgEvents = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = { organization: req.org._id };

    if (status && ["draft", "published", "cancelled"].includes(status)) {
      query.status = status;
    }

    if (search?.trim()) {
      query.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { category: { $regex: search.trim(), $options: "i" } },
        { venue: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const events = await Event.find(query).sort({ createdAt: -1 }).lean();
    res.status(200).json({ events });
  } catch {
    res.status(500).json({ message: "Failed to fetch events" });
  }
};

export const getEventById = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    }).lean();

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    res.status(200).json({ event });
  } catch {
    res.status(400).json({ message: "Invalid event ID" });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const {
      name,
      slug,
      description,
      category,
      date,
      startTime,
      endTime,
      mode,
      venue,
      organizerDetails,
      bannerUrl,
      logoUrl,
    } = req.body;

    if (name !== undefined) event.name = name.trim();
    if (description !== undefined) event.description = description.trim();
    if (category !== undefined) event.category = category.trim();
    if (date !== undefined) event.date = new Date(date);
    if (startTime !== undefined) event.startTime = startTime.trim();
    if (endTime !== undefined) event.endTime = endTime.trim();
    if (mode !== undefined) event.mode = mode === "online" ? "online" : "offline";
    if (venue !== undefined) event.venue = venue.trim();
    if (organizerDetails !== undefined) event.organizerDetails = organizerDetails.trim();

    if (slug !== undefined && slug.trim() && slug.trim().toLowerCase() !== event.slug) {
      event.slug = await generateUniqueSlug(Event, slug, event._id);
    }

    if (req.body.contactInfo !== undefined || req.body.contactEmail !== undefined || req.body.contactPhone !== undefined) {
      const parsedContact = parseJsonField(req.body.contactInfo, {
        email: req.body.contactEmail ?? event.contactInfo?.email,
        phone: req.body.contactPhone ?? event.contactInfo?.phone,
      });
      event.contactInfo = {
        email: parsedContact.email?.trim() || "",
        phone: parsedContact.phone?.trim() || "",
      };
    }

    if (req.files?.banner?.[0]) {
      event.bannerUrl = getUploadedFileUrl(req.files.banner[0]);
    } else if (bannerUrl !== undefined) {
      event.bannerUrl = bannerUrl.trim();
    }

    if (req.files?.logo?.[0]) {
      event.logoUrl = getUploadedFileUrl(req.files.logo[0]);
    } else if (logoUrl !== undefined) {
      event.logoUrl = logoUrl.trim();
    }

    await event.save();
    res.status(200).json({ event });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstErr = Object.values(error.errors)[0]?.message || "Invalid event details";
      return res.status(400).json({ message: firstErr });
    }
    res.status(500).json({ message: "Failed to update event" });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    await Registration.deleteMany({ event: event._id, organization: req.org._id });
    res.status(200).json({ message: "Event deleted" });
  } catch {
    res.status(500).json({ message: "Failed to delete event" });
  }
};

export const uploadEventAsset = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No image file provided" });
  }
  res.status(201).json({ url: getUploadedFileUrl(req.file) });
};

const ALLOWED_SECTION_TYPES = new Set([
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faqs",
  "contact",
]);

export const updateLandingPage = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const { theme, hero, sections } = req.body;

    if (theme && typeof theme === "object") {
      event.landingPage.theme = {
        template: ["classic", "modern"].includes(theme.template)
          ? theme.template
          : event.landingPage.theme?.template || "classic",
        primaryColor: typeof theme.primaryColor === "string" && theme.primaryColor.trim()
          ? theme.primaryColor.trim()
          : "#047857",
        backgroundColor: typeof theme.backgroundColor === "string" && theme.backgroundColor.trim()
          ? theme.backgroundColor.trim()
          : "#fafaf9",
        fontFamily: ["sans", "serif", "mono"].includes(theme.fontFamily)
          ? theme.fontFamily
          : "sans",
      };
    }

    if (hero && typeof hero === "object") {
      event.landingPage.hero = {
        heading: typeof hero.heading === "string" ? hero.heading.trim() : event.name,
        subheading: typeof hero.subheading === "string" ? hero.subheading.trim() : "",
        bannerUrl: typeof hero.bannerUrl === "string" ? hero.bannerUrl.trim() : "",
        highlights: Array.isArray(hero.highlights)
          ? hero.highlights.map((h) => String(h).trim()).filter(Boolean)
          : [],
      };
    }

    if (Array.isArray(sections)) {
      const sanitized = [];
      for (let i = 0; i < sections.length; i += 1) {
        const s = sections[i];
        if (!s || !ALLOWED_SECTION_TYPES.has(s.type)) continue;
        sanitized.push({
          id: String(s.id || `sec-${s.type}-${i}`),
          type: s.type,
          title: typeof s.title === "string" && s.title.trim() ? s.title.trim() : s.type,
          enabled: s.enabled !== false,
          order: i,
          data: s.data && typeof s.data === "object" ? s.data : {},
        });
      }
      event.landingPage.sections = sanitized;
    }

    await event.save();
    res.status(200).json({ event });
  } catch {
    res.status(500).json({ message: "Failed to save landing page" });
  }
};
