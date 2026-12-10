import mongoose from "mongoose";

const responseItemSchema = new mongoose.Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed, default: "" },
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    ticketCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    ticketCategoryName: {
      type: String,
      required: true,
    },
    participantName: {
      type: String,
      required: true,
      trim: true,
    },
    participantEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },
    participantPhone: {
      type: String,
      default: "",
      trim: true,
    },
    responses: {
      type: [responseItemSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
  },
  { timestamps: true }
);

registrationSchema.index(
  { event: 1, participantEmail: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "confirmed",
      participantEmail: { $gt: "" },
    },
  }
);

const Registration = mongoose.model("Registration", registrationSchema);
export default Registration;
