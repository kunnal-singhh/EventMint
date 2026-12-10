import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_key";
process.env.ADMIN_EMAIL = "admin@eventmint.app";
process.env.ADMIN_PASSWORD = "AdminPassword123!";

const { default: app } = await import("../server.js");

let mongoServer;
let orgAToken;
let orgAId;
let orgBToken;
let eventId;
let eventSlug;
let ticketId;
let registrationId;
let adminToken;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("EventMint End-to-End API", () => {
  it("registers and logs in two separate organizations", async () => {
    const resA = await request(app).post("/api/auth/register").send({
      name: "Alpha Org",
      email: "alpha@org.test",
      phone: "9876543210",
      password: "Password123!",
      description: "Org A",
    });
    assert.equal(resA.status, 201);
    assert.ok(resA.body.accessToken);
    orgAToken = resA.body.accessToken;
    orgAId = resA.body.organization.id;

    const resB = await request(app).post("/api/auth/register").send({
      name: "Beta Org",
      email: "beta@org.test",
      phone: "9876543211",
      password: "Password123!",
    });
    assert.equal(resB.status, 201);
    orgBToken = resB.body.accessToken;

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${orgAToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.organization.email, "alpha@org.test");
  });

  it("creates an event, configures landing page, form fields, and tickets, then publishes", async () => {
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();
    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({
        name: "Builders Summit 2027",
        category: "Conference",
        description: "Engineering summit for builders.",
        date: futureDate,
        startTime: "10:00",
        endTime: "17:00",
        mode: "offline",
        venue: "Main Hall",
      });
    assert.equal(createRes.status, 201);
    eventId = createRes.body.event._id;
    eventSlug = createRes.body.event.slug;

    const lpRes = await request(app)
      .put(`/api/events/${eventId}/landing-page`)
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({
        theme: { template: "modern", primaryColor: "#047857", backgroundColor: "#fafaf9", fontFamily: "sans" },
        hero: { heading: "Builders Summit", subheading: "Ship faster", highlights: ["Free pass"] },
        sections: [{ id: "s1", type: "about", title: "About", enabled: true, order: 0, data: { content: "Summit details" } }],
      });
    assert.equal(lpRes.status, 200);
    assert.equal(lpRes.body.event.landingPage.theme.template, "modern");

    const formRes = await request(app)
      .put(`/api/events/${eventId}/form-fields`)
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({
        formFields: [
          { fieldId: "full_name", label: "Full Name", type: "short_text", required: true },
          { fieldId: "email", label: "Email", type: "email", required: true },
          { fieldId: "role", label: "Role", type: "dropdown", required: true, options: ["Student", "Engineer"] },
        ],
      });
    assert.equal(formRes.status, 200);

    const ticketRes = await request(app)
      .put(`/api/events/${eventId}/tickets`)
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({
        ticketCategories: [{ name: "Single Seat Pass", description: "Limited to 1", capacity: 1 }],
        maxRegistrations: 1,
      });
    assert.equal(ticketRes.status, 200);
    ticketId = ticketRes.body.event.ticketCategories[0]._id;

    const pubRes = await request(app)
      .patch(`/api/events/${eventId}/status`)
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({ status: "published" });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.event.status, "published");
  });

  it("enforces server-side multi-tenant isolation between organizations", async () => {
    const getOther = await request(app)
      .get(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${orgBToken}`);
    assert.equal(getOther.status, 404);

    const exportOther = await request(app)
      .get(`/api/events/${eventId}/participants/export`)
      .set("Authorization", `Bearer ${orgBToken}`);
    assert.equal(exportOther.status, 404);
  });

  it("handles public directory, duplicate guard, atomic capacity limit, cancellation, and CSV export", async () => {
    const dirRes = await request(app).get("/api/public/events");
    assert.equal(dirRes.status, 200);
    assert.equal(dirRes.body.events.length, 1);

    const pubGet = await request(app).get(`/api/public/events/${eventSlug}`);
    assert.equal(pubGet.status, 200);
    assert.equal(pubGet.body.availability.canRegister, true);

    const badReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: { full_name: "", email: "not-an-email", role: "Engineer" },
      });
    assert.equal(badReg.status, 400);

    const okReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: { full_name: "Priya Sharma", email: "priya@example.com", role: "Engineer" },
      });
    assert.equal(okReg.status, 201);
    registrationId = okReg.body.registration.registrationId;
    assert.ok(registrationId.startsWith("EM-"));

    const soldOutReg = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: { full_name: "Second User", email: "second@example.com", role: "Student" },
      });
    assert.equal(soldOutReg.status, 400);

    const confirmRes = await request(app).get(`/api/public/registrations/${registrationId}`);
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.body.registration.participantName, "Priya Sharma");

    const listRes = await request(app)
      .get(`/api/events/${eventId}/participants`)
      .set("Authorization", `Bearer ${orgAToken}`);
    assert.equal(listRes.status, 200);
    const regDbId = listRes.body.participants[0]._id;

    const cancelRes = await request(app)
      .patch(`/api/events/${eventId}/participants/${regDbId}/cancel`)
      .set("Authorization", `Bearer ${orgAToken}`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.registration.status, "cancelled");

    const secondUserOk = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: { full_name: "Second User", email: "second@example.com", role: "Student" },
      });
    assert.equal(secondUserOk.status, 201);

    const dupEmailReg = await request(app)
      .patch(`/api/events/${eventId}/participants/${regDbId}/cancel`)
      .set("Authorization", `Bearer ${orgAToken}`);
    assert.equal(dupEmailReg.status, 404);

    // Increase capacity to test duplicate-email 409 guard while seats are open
    await request(app)
      .put(`/api/events/${eventId}/tickets`)
      .set("Authorization", `Bearer ${orgAToken}`)
      .send({
        ticketCategories: [{ _id: ticketId, name: "Single Seat Pass", capacity: 3 }],
        maxRegistrations: 3,
      });

    const dupBlocked = await request(app)
      .post(`/api/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: { full_name: "Second User Again", email: "second@example.com", role: "Student" },
      });
    assert.equal(dupBlocked.status, 409);

    const csvRes = await request(app)
      .get(`/api/events/${eventId}/participants/export`)
      .set("Authorization", `Bearer ${orgAToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers["content-type"], /text\/csv/);
    assert.match(csvRes.text, /Second User/);
    assert.match(csvRes.text, /Student/);
  });

  it("supports admin login, org deactivation, and event takedown", async () => {
    const loginRes = await request(app).post("/api/admin/login").send({
      email: "admin@eventmint.app",
      password: "AdminPassword123!",
    });
    assert.equal(loginRes.status, 200);
    adminToken = loginRes.body.adminToken;

    const overviewRes = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(overviewRes.status, 200);
    assert.equal(overviewRes.body.stats.totalOrganizations, 2);
    assert.equal(overviewRes.body.stats.totalRegistrations, 1);

    const deactRes = await request(app)
      .patch(`/api/admin/organizations/${orgAId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(deactRes.status, 200);

    const blockedLogin = await request(app).post("/api/auth/login").send({
      email: "alpha@org.test",
      password: "Password123!",
    });
    assert.equal(blockedLogin.status, 403);

    const hiddenPublic = await request(app).get(`/api/public/events/${eventSlug}`);
    assert.equal(hiddenPublic.status, 404);

    await request(app)
      .patch(`/api/admin/organizations/${orgAId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: true });

    const takedownRes = await request(app)
      .patch(`/api/admin/events/${eventId}/moderate`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ action: "take_down", reason: "Policy violation" });
    assert.equal(takedownRes.status, 200);
    assert.equal(takedownRes.body.event.status, "taken_down");

    const afterTakedown = await request(app).get(`/api/public/events/${eventSlug}`);
    assert.equal(afterTakedown.status, 404);
  });
});
