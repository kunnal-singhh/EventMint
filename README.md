# EventMint — Event Management & Registration Platform

EventMint is a multi-tenant event management and registration platform where organizations register, create events, build custom event landing pages and dynamic registration forms, manage free ticket categories with seat limits, publish public event links, and track/export participant registrations.

---

## Tech Stack & Choices

- **Frontend**: React (Vite), Tailwind CSS v4, React Router, Axios, Lucide Icons
  - Fast SPA workflow with shared landing page rendering between the builder preview and the public `/event/:slug` route.
- **Backend**: Node.js, Express 5, MongoDB + Mongoose
  - **Why MongoDB**: Events have flexible, dynamic structures—ordered landing page sections (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), customizable registration form fields, and variable ticket tiers—which map cleanly to embedded subdocuments on `Event` while keeping `Registration` records normalized for indexed search and filtering.
  - **Atomic Capacity Control**: Ticket categories are embedded on `Event`, allowing `Event.findOneAndUpdate` with `$elemMatch` (`registeredCount < capacity`) and `totalRegistrations < maxRegistrations` to reserve seats atomically in one database operation without requiring MongoDB replica-set transactions.
- **Authentication**: JWT access tokens (15m) + SHA-256 hashed refresh tokens stored in `Session` (httpOnly cookie) with bcrypt password hashing and strict server-side `organization: req.org._id` tenant scoping.
- **File Uploads**: `multer` local disk storage served from `/uploads` so the app runs out-of-the-box locally without external storage keys.
- **Email**: Brevo HTTPS Email API (`BREVO_API_KEY`) for participant confirmation emails, skipping gracefully in local dev if no key is configured.

---

## Database Schema

1. **`Organization`**
   - `name`, `email` (unique), `phone`, `password` (bcrypt), `logoUrl`, `description`, `timestamps`
2. **`Session`**
   - `organization` (ref `Organization`), `refreshTokenHash`, `ip`, `userAgent`, `revoked`, `timestamps`
3. **`Event`**
   - `organization` (ref `Organization`), `slug` (unique), `status` (`draft | published | cancelled`), `isRegistrationOpen`
   - Basic info & media: `name`, `description`, `category`, `date`, `startTime`, `endTime`, `mode` (`online | offline`), `venue`, `organizerDetails`, `contactInfo`, `bannerUrl`, `logoUrl`
   - `landingPage`: `{ theme, hero, sections[] }`
   - `formFields[]`: `{ fieldId, label, type, required, placeholder, options[] }`
   - `ticketCategories[]`: `{ _id, name, description, capacity, registeredCount }`
   - Window & cap: `registrationStartDate`, `registrationEndDate`, `maxRegistrations`, `totalRegistrations`
4. **`Registration`**
   - `registrationId` (unique, e.g. `EM-2026-4F9A1C`), `event` (ref `Event`), `organization` (ref `Organization`)
   - `ticketCategoryId`, `ticketCategoryName`
   - `participantName`, `participantEmail`, `participantPhone`
   - `responses[]`: `{ fieldId, label, type, value }`
   - `status` (`confirmed | cancelled`), `timestamps`

---

## Local Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Optional: creates demo org + sample published event
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to `http://localhost:5000`.

### Test Organization Credentials (after running `npm run seed`)
- **Email**: `demo@eventmint.app`
- **Password**: `Password123!`
- **Sample Public Event**: `/event/techfest-2027`

---

## Features Status

### Completed (Core Modules 1–9 + 11)
- **Module 1**: Organization sign-up (with logo upload), login, refresh-token session rotation, logout, and server-side multi-tenant access control.
- **Module 2**: Organization dashboard with summary metrics, upcoming/past event tabs, recent registrations, and quick create action.
- **Module 3**: Event creation & editing with banner/logo uploads.
- **Module 4**: Landing page builder with 2 layout templates (`classic`, `modern`), color & typography customization, hero & highlights editor, add/remove/toggle/reorder sections (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), and pre-publish preview (`/events/:id/preview`).
- **Module 5**: Dynamic registration form builder supporting all 9 core field types, custom options, mandatory/optional flags, quick presets, and client + server validation.
- **Module 6**: Free ticket categories with per-tier capacity, overall event registration cap, and registration start/end window.
- **Module 7**: Unique readable public URLs (`/event/:slug`) with publish/unpublish, close/reopen registrations, and cancel controls.
- **Module 8**: Public participant registration with atomic seat reservation, unique registration ID, confirmation page, and Brevo confirmation email support.
- **Module 9**: Per-event management dashboard with ticket breakdown stats, participant detail modal, search (name/email/phone/ID), filters (ticket category & date range), and CSV export.

### Skipped / Not Implemented (Bonus Items)
- Module 10 (Platform-level Super Admin Panel)
- QR code ticket PDF/image download
- Drag-and-drop reordering (implemented with accessible Up/Down controls)
- File-upload field type inside participant registration forms
- Automated test suite

---

## Assumptions
- All registrations are free (no payment flow).
- Participants register without creating accounts; confirmation is looked up by unique `registrationId` and sent via email when `BREVO_API_KEY` is configured.
- Uploaded images are stored locally under `backend/uploads/` for straightforward local evaluation.
