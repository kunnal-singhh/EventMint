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
      ? await getUploadedFileUrl(req.files.banner[0])
      : (bannerUrl?.trim() || "");
    const resolvedLogoUrl = req.files?.logo?.[0]
      ? await getUploadedFileUrl(req.files.logo[0])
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
      event.bannerUrl = await getUploadedFileUrl(req.files.banner[0]);
    } else if (bannerUrl !== undefined) {
      event.bannerUrl = bannerUrl.trim();
    }

    if (req.files?.logo?.[0]) {
      event.logoUrl = await getUploadedFileUrl(req.files.logo[0]);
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
  const url = await getUploadedFileUrl(req.file);
  res.status(201).json({ url });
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

const ALLOWED_FIELD_TYPES = new Set([
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
]);

const OPTION_FIELD_TYPES = new Set(["dropdown", "radio", "checkbox"]);

export const updateFormFields = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const { formFields } = req.body;
    if (!Array.isArray(formFields) || formFields.length === 0) {
      return res.status(400).json({ message: "At least one form field is required" });
    }

    const usedIds = new Set();
    const sanitized = [];

    for (let i = 0; i < formFields.length; i += 1) {
      const f = formFields[i];
      if (!f || !f.label?.trim()) {
        return res.status(400).json({ message: `Field #${i + 1} must have a label` });
      }
      if (!ALLOWED_FIELD_TYPES.has(f.type)) {
        return res.status(400).json({ message: `Invalid field type for "${f.label}"` });
      }

      let fieldId = String(f.fieldId || f.label)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      if (!fieldId) fieldId = `field_${i + 1}`;
      if (usedIds.has(fieldId)) {
        fieldId = `${fieldId}_${i + 1}`;
      }
      usedIds.add(fieldId);

      const options = OPTION_FIELD_TYPES.has(f.type) && Array.isArray(f.options)
        ? f.options.map((opt) => String(opt).trim()).filter(Boolean)
        : [];

      if (OPTION_FIELD_TYPES.has(f.type) && options.length === 0) {
        return res.status(400).json({
          message: `Field "${f.label.trim()}" requires at least one option`,
        });
      }

      sanitized.push({
        fieldId,
        label: f.label.trim(),
        type: f.type,
        required: Boolean(f.required),
        placeholder: typeof f.placeholder === "string" ? f.placeholder.trim() : "",
        options,
      });
    }

    event.formFields = sanitized;
    await event.save();

    res.status(200).json({ event });
  } catch {
    res.status(500).json({ message: "Failed to save form fields" });
  }
};

export const updateTicketsAndSettings = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const {
      ticketCategories,
      maxRegistrations,
      registrationStartDate,
      registrationEndDate,
      isRegistrationOpen,
    } = req.body;

    if (!Array.isArray(ticketCategories) || ticketCategories.length === 0) {
      return res.status(400).json({ message: "At least one ticket category is required" });
    }

    const existingMap = new Map(
      event.ticketCategories.map((cat) => [String(cat._id), cat])
    );

    const incomingIds = new Set(
      ticketCategories.filter((c) => c._id).map((c) => String(c._id))
    );

    for (const [existingId, existingCat] of existingMap.entries()) {
      if (!incomingIds.has(existingId) && existingCat.registeredCount > 0) {
        return res.status(400).json({
          message: `Cannot remove "${existingCat.name}" because it already has ${existingCat.registeredCount} registration(s)`,
        });
      }
    }

    const sanitizedCategories = [];
    for (let i = 0; i < ticketCategories.length; i += 1) {
      const cat = ticketCategories[i];
      if (!cat?.name?.trim()) {
        return res.status(400).json({ message: `Ticket category #${i + 1} needs a name` });
      }
      const capacity = Number(cat.capacity);
      if (!Number.isInteger(capacity) || capacity < 1) {
        return res.status(400).json({
          message: `Capacity for "${cat.name.trim()}" must be a whole number of at least 1`,
        });
      }

      const existing = cat._id ? existingMap.get(String(cat._id)) : null;
      const registeredCount = existing ? existing.registeredCount : 0;

      if (capacity < registeredCount) {
        return res.status(400).json({
          message: `Capacity for "${cat.name.trim()}" cannot be less than current registrations (${registeredCount})`,
        });
      }

      sanitizedCategories.push({
        ...(existing ? { _id: existing._id } : {}),
        name: cat.name.trim(),
        description: typeof cat.description === "string" ? cat.description.trim() : "",
        capacity,
        registeredCount,
      });
    }

    const parsedMax =
      maxRegistrations === null || maxRegistrations === "" || maxRegistrations === undefined
        ? null
        : Number(maxRegistrations);

    if (parsedMax !== null) {
      if (!Number.isInteger(parsedMax) || parsedMax < 1) {
        return res.status(400).json({ message: "Maximum event registration limit must be at least 1" });
      }
      if (parsedMax < event.totalRegistrations) {
        return res.status(400).json({
          message: `Maximum limit cannot be lower than current registrations (${event.totalRegistrations})`,
        });
      }
    }

    const startDate = registrationStartDate ? new Date(registrationStartDate) : null;
    const endDate = registrationEndDate ? new Date(registrationEndDate) : null;

    if (startDate && endDate && endDate < startDate) {
      return res.status(400).json({
        message: "Registration end date must be after the start date",
      });
    }

    event.ticketCategories = sanitizedCategories;
    event.maxRegistrations = parsedMax;
    event.registrationStartDate = startDate;
    event.registrationEndDate = endDate;
    if (typeof isRegistrationOpen === "boolean") {
      event.isRegistrationOpen = isRegistrationOpen;
    }

    await event.save();
    res.status(200).json({ event });
  } catch {
    res.status(500).json({ message: "Failed to save ticket settings" });
  }
};

export const updateEventStatus = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.org._id,
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const { status, isRegistrationOpen } = req.body;

    if (status !== undefined) {
      if (!["draft", "published", "cancelled"].includes(status)) {
        return res.status(400).json({ message: "Invalid event status" });
      }
      if (event.status === "taken_down") {
        return res.status(403).json({
          message: "This event was taken down by platform administration and cannot be republished",
        });
      }
      if (status === "published" && (!event.ticketCategories || event.ticketCategories.length === 0)) {
        return res.status(400).json({ message: "Add at least one ticket category before publishing" });
      }
      event.status = status;
    }

    if (typeof isRegistrationOpen === "boolean") {
      event.isRegistrationOpen = isRegistrationOpen;
    }

    await event.save();
    res.status(200).json({ event });
  } catch {
    res.status(500).json({ message: "Failed to update event status" });
  }
};
