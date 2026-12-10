import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./src/config/db.js";
import Organization from "./src/models/organization.model.js";
import Event from "./src/models/event.model.js";

dotenv.config();

const seed = async () => {
  await connectDB();

  let org = await Organization.findOne({ email: "demo@eventmint.app" });
  if (!org) {
    org = await Organization.create({
      name: "Acme Developer Community",
      email: "demo@eventmint.app",
      phone: "+91 98765 43210",
      password: "Password123!",
      description: "Student and developer chapter hosting technical workshops, hackathons, and meetups.",
    });
    console.log("Created demo organization: demo@eventmint.app / Password123!");
  } else {
    console.log("Demo organization already exists.");
  }

  const existingEvent = await Event.findOne({ slug: "techfest-2027" });
  if (!existingEvent) {
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);

    await Event.create({
      organization: org._id,
      name: "TechFest 2027",
      slug: "techfest-2027",
      description:
        "A full-day engineering conference featuring hands-on workshops, architecture talks, and networking.",
      category: "Conference",
      date: nextMonth,
      startTime: "09:30",
      endTime: "17:30",
      mode: "offline",
      venue: "Main Auditorium, Innovation Center",
      organizerDetails: "Acme Developer Community",
      contactInfo: {
        email: "demo@eventmint.app",
        phone: "+91 98765 43210",
      },
      status: "published",
      isRegistrationOpen: true,
      maxRegistrations: 200,
      landingPage: {
        theme: {
          template: "classic",
          primaryColor: "#047857",
          backgroundColor: "#fafaf9",
          fontFamily: "sans",
        },
        hero: {
          heading: "TechFest 2027",
          subheading: "Build, ship, and learn with engineers across the city.",
          bannerUrl: "",
          highlights: [
            "Hands-on system design and MERN workshops",
            "Free entry pass with certificate of participation",
            "Lunch and networking sessions included",
          ],
        },
        sections: [
          {
            id: "sec-about",
            type: "about",
            title: "About the Event",
            enabled: true,
            order: 0,
            data: {
              content:
                "TechFest 2027 brings together students and builders for practical sessions on full-stack engineering, API design, and deployment.",
            },
          },
          {
            id: "sec-schedule",
            type: "schedule",
            title: "Event Schedule",
            enabled: true,
            order: 1,
            data: {
              items: [
                { time: "09:30 AM", title: "Check-in & Morning Coffee", description: "Badge pickup at main lobby." },
                { time: "10:30 AM", title: "Keynote: Designing Multi-Tenant Apps", description: "Data isolation and clean APIs." },
                { time: "02:00 PM", title: "Workshop Track", description: "Hands-on full-stack build session." },
              ],
            },
          },
          {
            id: "sec-venue",
            type: "venue",
            title: "Venue Details",
            enabled: true,
            order: 2,
            data: {
              mode: "offline",
              address: "Main Auditorium, Innovation Center",
              notes: "Bring a valid photo ID for entry at Gate 2.",
            },
          },
          {
            id: "sec-faqs",
            type: "faqs",
            title: "FAQs",
            enabled: true,
            order: 3,
            data: {
              items: [
                {
                  question: "Is registration free?",
                  answer: "Yes, all ticket categories for TechFest 2027 are completely free.",
                },
              ],
            },
          },
          {
            id: "sec-contact",
            type: "contact",
            title: "Contact Information",
            enabled: true,
            order: 4,
            data: {
              email: "demo@eventmint.app",
              phone: "+91 98765 43210",
              note: "Reach out between 10 AM and 6 PM IST.",
            },
          },
        ],
      },
      formFields: [
        { fieldId: "full_name", label: "Full Name", type: "short_text", required: true, placeholder: "Your full name", options: [] },
        { fieldId: "email", label: "Email Address", type: "email", required: true, placeholder: "you@example.com", options: [] },
        { fieldId: "phone", label: "Phone Number", type: "phone", required: true, placeholder: "+91 98765 43210", options: [] },
        { fieldId: "college", label: "College / Company", type: "short_text", required: false, placeholder: "Institution or workplace", options: [] },
      ],
      ticketCategories: [
        { name: "General Admission", description: "Open to all attendees", capacity: 120, registeredCount: 0 },
        { name: "Student Pass", description: "Valid student ID required at entry", capacity: 80, registeredCount: 0 },
      ],
    });
    console.log("Created demo published event: /event/techfest-2027");
  }

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
