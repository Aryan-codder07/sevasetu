# SevaSetu — Real-Time Home Service Booking Platform (Dehradun)

**SevaSetu** is a full-stack **MERN** web application connecting **Customers**, **KYC-verified Local Vendors**, and **Admins** in Dehradun, Uttarakhand. Built to fulfill all 24 Functional Requirements (FR1–FR24) and Non-Functional Requirements of the SevaSetu SRS v1.0.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Redux Toolkit, React Router v7, Axios, Socket.io Client, Recharts, `@react-google-maps/api`, Lucide Icons |
| **Backend** | Node.js, Express.js, Socket.io, Mongoose, JWT (24h), Bcrypt (12 rounds), Helmet, Express Rate Limit, Express Validator |
| **Database** | MongoDB Atlas (Compound Partial Unique Index for Atomic Slot Locking) |
| **Integrations** | Razorpay (Orders, HMAC Verification & Auto-Refunds), Cloudinary (Images & KYC Docs), Nodemailer (Email OTP), PDFKit (Invoices), Google Maps JS API |

---

## Complete SRS Requirement Checklist

### Module 1: Authentication & Authorization
- **FR1:** Register with **Email + 10-digit Phone** (both unique & validated)
- **FR2:** Login using JWT Token (24-hour expiry)
- **FR3:** Role-Based Access Control (separate dashboards & API guards for **Customer**, **Vendor**, **Admin**)
- **FR4:** Forgot Password via **Email OTP** (hashed SHA-256 OTP, 10-minute expiry, Nodemailer SMTP)

### Module 2: Service Management
- **FR5:** Approved Vendors can Add, Edit, Delete services (with Cloudinary image upload)
- **FR6:** Category filtering (`Plumbing`, `Electrical`, `Cleaning`, `Salon`, `Tutor`, `AC & Appliance`, `Carpentry`, `Painting`)
- **FR7:** Dehradun Locality search (`Rajpur Road`, `Clement Town`, `Jakhan`, `GMS Road`, `Race Course`, etc.)

### Module 3: Booking Management
- **FR8:** Date & Time Slot booking
- **FR9:** **Atomic Slot Locking System** (MongoDB unique partial index on `slotLockKey` + live availability endpoint) preventing double-booking
- **FR10:** **5-minute Vendor Acceptance Window** with live countdown timer & automatic background timeout cancellation + slot release
- **FR11:** Status flow: `Pending` → `Accepted` → `On-The-Way` → `In-Progress` → `Completed` / `Cancelled`
- **FR12:** Customer cancellation allowed before service starts (`Pending`, `Accepted`, `On-The-Way`) with auto-refund for prepaid bookings

### Module 4: Real-Time Tracking & Chat
- **FR13:** Live Vendor GPS tracking via Socket.io + Google Maps API after booking is accepted
- **FR14:** Persistent real-time In-App Chat between Customer and Vendor per booking (with typing indicators)
- **FR15:** Real-time booking status notifications pushed via Socket.io + stored in MongoDB

### Module 5: Payment System
- **FR16:** Razorpay Checkout (UPI, Card, NetBanking) with server-side HMAC-SHA256 verification
- **FR17:** Cash on Delivery (COD) option
- **FR18:** Server-generated **PDF Invoice** download via PDFKit (`GET /api/payment/:bookingId/invoice`)
- **FR19:** **10% Admin Commission / 90% Vendor Payout** calculated server-side on every booking
- **NFR Auto-Refund:** Automatic Razorpay refund triggered on payment failure-after-capture, 5-min timeout, or pre-start cancellation

### Module 6: Review & Rating
- **FR20:** Reviews strictly restricted to `Completed` bookings (one per booking)
- **FR21:** 1–5 star ratings with automatic service & vendor rating recalculation

### Module 7: Admin Panel
- **FR22:** Vendor KYC approval / rejection queue with document previews & rejection reason
- **FR23:** Interactive Recharts dashboards (Revenue & Commission trend, Booking Status pie chart, Category bar chart)
- **FR24:** Coupon code management (e.g., `DOON50`, `WELCOME15`)

---

## Project Structure

```
d:\projectnew/
├── package.json            # Root scripts (install:all, dev, build, seed)
├── server/
│   ├── .env.example        # Backend environment variables template
│   └── src/
│       ├── app.js          # Express app, Helmet, CORS, rate-limit, routes
│       ├── server.js       # HTTP + Socket.io + MongoDB + 5-min timeout sweeper
│       ├── seed.js         # Idempotent seed script (Admin, Vendors, Services, DOON50)
│       ├── config/         # db, cloudinary, razorpay, mailer, constants
│       ├── models/         # User, Service, Booking, Payment, Review, Message, Notification, Coupon
│       ├── middleware/     # auth, upload, validate, errorHandler
│       ├── socket/         # Socket.io JWT auth, chat, live GPS, notifications
│       ├── utils/          # jwt, pricing, invoice (PDFKit), bookingTimeout
│       ├── controllers/    # All 10 module controllers
│       └── routes/         # All 10 Express route modules
└── client/
    ├── .env.example        # Frontend environment variables template
    └── src/
        ├── constants/      # Dehradun localities, categories, slots, helpers
        ├── services/       # Axios API client & Socket.io singleton
        ├── store/          # Redux Toolkit slices (auth, services, bookings, notifications)
        ├── components/     # Navbar, Footer, BookingModal, LiveTrackingMap, BookingChat, KycForm
        └── pages/          # Home, Services, Detail, Auth, Profile, BookingDetail, 3 Dashboards
```

---

## Quick Setup Guide

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example files and fill in your real credentials:
- **Backend:** copy `server/.env.example` → `server/.env`
  - `MONGO_URI` (MongoDB Atlas connection string)
  - `JWT_SECRET` (strong random secret)
  - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (e.g., Gmail App Password for OTP email)
- **Frontend:** copy `client/.env.example` → `client/.env`
  - `VITE_GOOGLE_MAPS_API_KEY` (Google Maps JavaScript API)
  - `VITE_RAZORPAY_KEY_ID` (same Razorpay Key ID as backend)

### 3. Seed Database (Optional Sample Data)
Seeds an Admin, 4 approved Dehradun vendors, 7 home services, a sample customer, and coupons `DOON50` & `WELCOME15`:
```bash
npm run seed
```
**Seeded Accounts:**
- **Admin:** `admin@sevasetu.in` / `Admin@12345`
- **Vendors:** `plumber@sevasetu.in`, `electrician@sevasetu.in`, `cleaning@sevasetu.in`, `salon@sevasetu.in` / `Vendor@12345`
- **Customer:** `customer@sevasetu.in` / `Customer@12345`

### 4. Run Both Server & Client
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api/health
- **Interactive API Docs (Swagger UI):** http://localhost:5000/api/docs
- **OpenAPI JSON:** http://localhost:5000/api/openapi.json
- **Postman Collection:** [server/docs/SevaSetu.postman_collection.json](server/docs/SevaSetu.postman_collection.json)

### 5. Run Automated Backend Tests
```bash
npm test
```

### 6. Production Build
```bash
npm run build
```

---

## Key API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register customer or vendor (email + phone) |
| `POST` | `/api/auth/login` | Public | Login with email/phone & get 24h JWT |
| `POST` | `/api/auth/forgot-password` | Public | Send 6-digit OTP via Email |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP & reset password |
| `GET` | `/api/services` | Public | Search/filter services by category, locality, price |
| `POST` | `/api/services` | Approved Vendor | Create service (with Cloudinary image) |
| `GET` | `/api/bookings/availability` | Public | Live slot availability for vendor + date |
| `POST` | `/api/bookings` | Customer | Lock slot & create booking |
| `PUT` | `/api/bookings/:id/status` | Participant | Update status / cancel (+ auto-refund) |
| `POST` | `/api/payment/create-order` | Customer | Create Razorpay order |
| `POST` | `/api/payment/verify` | Customer | Verify HMAC signature & confirm payment |
| `POST` | `/api/payment/failed` | Customer | Log failure & trigger auto-refund if captured |
| `POST` | `/api/payment/webhook` | Razorpay (HMAC) | Server-to-server payment & refund sync |
| `GET` | `/api/payment/:bookingId/invoice` | Participant/Admin | Download PDF invoice |
| `GET` | `/api/docs` | Public | Interactive Swagger UI API docs |

---

## Cloudinary Setup (2 Minutes — Free Tier)

1. Create a free account at https://cloudinary.com
2. Open **Dashboard → API Keys** and copy:
   - `Cloud Name` → `CLOUDINARY_CLOUD_NAME`
   - `API Key` → `CLOUDINARY_API_KEY`
   - `API Secret` → `CLOUDINARY_API_SECRET`
3. Paste those 3 values into `server/.env` (and Render dashboard in production).

This enables **Profile Photo**, **Service Image**, and **Vendor KYC Document** uploads.

---

## Production Deployment Guide (Render + Vercel)

### 1. Deploy Backend on Render (`render.yaml`)
1. Push your repo to GitHub (make sure `server/.env` & `client/.env` are NOT committed — they are gitignored).
2. In Render → **New + → Blueprint**, select your GitHub repo. Render auto-detects [render.yaml](render.yaml).
3. Fill the prompted secret env vars (`MONGO_URI`, `RAZORPAY_*`, `CLOUDINARY_*`, `SMTP_*`, and `CLIENT_URL` once Vercel URL is ready).
4. Note your live backend URL (e.g., `https://sevasetu-api.onrender.com`).

### 2. Deploy Frontend on Vercel (`client/vercel.json`)
1. In Vercel → **Add New Project**, select your GitHub repo.
2. Set **Root Directory** to `client` (Framework Preset: **Vite**). [client/vercel.json](client/vercel.json) handles SPA routing rewrites & security headers automatically.
3. Add Environment Variables:
   - `VITE_API_URL=https://sevasetu-api.onrender.com/api`
   - `VITE_SOCKET_URL=https://sevasetu-api.onrender.com`
   - `VITE_RAZORPAY_KEY_ID=<your_razorpay_key_id>`
   - `VITE_GOOGLE_MAPS_API_KEY=` *(optional — OpenStreetMap works automatically without a key)*
4. Deploy and copy your Vercel URL (e.g., `https://sevasetu.vercel.app`), then set it as `CLIENT_URL` in Render.

### 3. Enable Razorpay Webhook (Production)
In Razorpay Dashboard → **Webhooks → Add New Webhook**:
- **URL:** `https://sevasetu-api.onrender.com/api/payment/webhook`
- **Events:** `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`
- **Secret:** copy into `RAZORPAY_WEBHOOK_SECRET` on Render.

### 4. Pre-Submission Security Checklist
- Rotate your MongoDB Atlas database user password if ever shared.
- Regenerate Razorpay test secret before final public repo push.
- Switch `NODE_ENV=production` so Ethereal dev SMTP fallback stays disabled and real `SMTP_*` is used.
| `POST` | `/api/reviews` | Customer | Rate completed booking (1–5 stars) |
| `GET` | `/api/chat/:bookingId` | Participant | Load booking chat history |
| `GET` | `/api/admin/analytics` | Admin | KPIs & chart series |
| `PUT` | `/api/admin/vendors/:id/kyc` | Admin | Approve or reject vendor KYC |
| `POST` | `/api/admin/coupons` | Admin | Create coupon code (e.g., `DOON50`) |
