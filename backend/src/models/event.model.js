import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ["about", "schedule", "speakers", "sponsors", "venue", "faqs", "contact"],
    },
    title: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const formFieldSchema = new mongoose.Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: [
        "short_text",
        "long_text",
        "email",
        "phone",
        "number",
        "dropdown",
        "radio",
        "checkbox",
        "date",
      ],
    },
    required: { type: Boolean, default: false },
    placeholder: { type: String, default: "", trim: true },
    options: { type: [String], default: [] },
  },
  { _id: false }
);

const ticketCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    capacity: { type: Number, required: true, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const eventSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
      maxlength: [160, "Event name cannot exceed 160 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Event category is required"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true,
    },
    mode: {
      type: String,
      enum: ["online", "offline"],
      default: "offline",
    },
    venue: {
      type: String,
      required: [true, "Venue or meeting location is required"],
      trim: true,
    },
    organizerDetails: {
      type: String,
      default: "",
      trim: true,
    },
    contactInfo: {
      email: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
    },
    bannerUrl: {
      type: String,
      default: "",
      trim: true,
    },
    logoUrl: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "cancelled", "taken_down"],
      default: "draft",
    },
    takedownReason: {
      type: String,
      default: "",
      trim: true,
    },
    isRegistrationOpen: {
      type: Boolean,
      default: true,
    },
    registrationStartDate: {
      type: Date,
      default: null,
    },
    registrationEndDate: {
      type: Date,
      default: null,
    },
    maxRegistrations: {
      type: Number,
      default: null,
      min: 1,
    },
    totalRegistrations: {
      type: Number,
      default: 0,
      min: 0,
    },
    landingPage: {
      theme: {
        template: { type: String, enum: ["classic", "modern"], default: "classic" },
        primaryColor: { type: String, default: "#047857" },
        backgroundColor: { type: String, default: "#fafaf9" },
        fontFamily: { type: String, enum: ["sans", "serif", "mono"], default: "sans" },
      },
      hero: {
        heading: { type: String, default: "" },
        subheading: { type: String, default: "" },
        bannerUrl: { type: String, default: "" },
        highlights: { type: [String], default: [] },
      },
      sections: {
        type: [sectionSchema],
        default: [],
      },
    },
    formFields: {
      type: [formFieldSchema],
      default: [],
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Event = mongoose.model("Event", eventSchema);
export default Event;
