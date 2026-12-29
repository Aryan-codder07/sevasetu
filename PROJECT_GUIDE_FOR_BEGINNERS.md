# SevaSetu — Beginner & Viva Guide (Made for Aryan Saini)

Ye guide specially freshers ke liye banayi gayi hai taaki tum **bina UI ya database tode** poore **SevaSetu** project ko aasani se samajh sako aur college viva / interviews me confidently explain kar sako!

---

## 1. Project Ka Simple Flow (Ek Line Me)
```text
User Browser (React + Vite + Tailwind + Redux)
      │
      ├── HTTP API Call (Axios + JWT Token) ──► Express Backend (server/src/app.js)
      │                                               │
      │                                               ├── Middleware (auth.js, validate.js)
      │                                               ├── Controller (logic)
      │                                               └── Mongoose Model ──► MongoDB Atlas (sevasetu DB)
      │
      └── Real-Time WebSocket (Socket.io) ────► Chat + Live GPS Tracking + Instant Notifications
```

---

## 2. Folder Structure (Kis File Me Kya Hai?)

### Backend (`D:\sevasetu\server\src\`)
| Folder / File | Simple Meaning |
|---|---|
| `server.js` | Server start karta hai (DB connect → HTTP → Socket.io → Port 5000). |
| `app.js` | Saari middleware (`cors`, `helmet`, `rateLimit`) aur sab API routes (`/api/...`) yahan connect hain. |
| `config/db.js` | MongoDB Atlas cloud database se connection banata hai. |
| `config/mailer.js` | Real Gmail SMTP (`SevaSetu <sevasetu.rdx@gmail.com>`) se HTML emails & OTP bhejta hai. |
| `config/cloudinary.js` | **ImageKit CDN** (first priority) → Cloudinary → local `/uploads/` fallback handle karta hai. |
| `config/razorpay.js` | Razorpay payment client setup karta hai. |
| `config/constants.js` | 14 categories, 48 Indian cities, time slots, booking statuses, 10% commission rule. |
| `middleware/auth.js` | Security guards: `protect` (login check), `authorize` (role check), `requireApprovedVendor` (KYC check). |
| `models/` | MongoDB tables (schemas): `User`, `Service`, `Booking`, `Payment`, `Review`, `Message`, `Notification`, `Coupon`, `ContactMessage`, `Plan`, `Subscription`, `WalletTransaction`, `AIEstimate`. |
| `controllers/` | Asli business logic (register, login, book, pay, upload proof, AI estimate, wallet, plans, video call). |
| `routes/` | URL ko controller function se jodta hai (e.g. `POST /api/bookings` → `createBooking`). |
| `utils/jwt.js` | Login ke baad 24h ka digital ID card (JWT token) banata & verify karta hai. |
| `utils/pricing.js` | Server-side coupon discount + 10% Admin Commission + 90% Vendor Payout calculate karta hai. |
| `utils/wallet.js` | Seva Coins safely add (`awardCoins`) & deduct (`debitCoins`) karta hai (max 20% rule). |
| `utils/gemini.js` | Uploaded photo ko Google **Gemini Vision (`gemini-3-flash-preview`)** ko bhej kar INR cost nikalta hai. |
| `utils/invoice.js` | PDFKit se instant downloadable GST-style PDF invoice banata hai. |
| `socket/index.js` | Real-time booking chat, typing indicator, notifications aur live vendor GPS broadcast karta hai. |

### Frontend (`D:\sevasetu\client\src\`)
| Folder / File | Simple Meaning |
|---|---|
| `App.jsx` | Saare frontend pages ke routes (`/`, `/services`, `/plans`, `/wallet`, `/ai-estimator`, `/login`, `/bookings/:id`, dashboards). |
| `services/api.js` | Axios helper — har API call me `Bearer <token>` automatic lagata hai. |
| `services/socket.js` | Socket.io client connection manage karta hai. |
| `store/slices/` | Redux Toolkit global state (`authSlice`, `serviceSlice`, `bookingSlice`, `notificationSlice`). |
| `context/LocationContext.jsx` | Login ke baad Live GPS auto-fetch + All-India custom location selector handle karta hai. |
| `constants/dehradun.js` | All-India cities list, 14 categories, `CATEGORY_IMAGES`, INR/date formatters. |
| `pages/` | Har screen ka UI (`HomePage`, `ServicesPage`, `ServiceDetailPage`, `BookingDetailPage`, `PlansPage`, `WalletPage`, `AiEstimatorPage`, `LoginPage`, `RegisterPage`, Dashboards). |
| `components/` | Reusable pieces (`Navbar`, `Footer`, `BookingModal`, `LiveTrackingMap`, `BeforeAfterSlider`, `VideoConsultModal`, `BookingChat`). |

---

## 3. Project Kaise Run Karein
```powershell
# Terminal 1 (Backend — port 5000)
cd D:\sevasetu
npm run dev:server

# Terminal 2 (Frontend — port 5173)
cd D:\sevasetu
npm run dev:client

# Automated Tests (20 tests)
npm --prefix server test

# Production Build Check
npm --prefix client run build
```

**Important URLs:**
- App: `http://localhost:5173`
- API Health: `http://localhost:5000/api/health`
- API Metadata / Integrations: `http://localhost:5000/api/meta`
- Swagger API Testing UI: `http://localhost:5000/api/docs`

**Admin Account:** `sevasetu.rdx@gmail.com` *(sirf ek hi admin account hai — password ya Gmail OTP se login)*

---

## 4. 8 WOW Features (Viva Me 1-1 Line Me Kaise Samjhayein)
1. **AI Price Estimator (`/ai-estimator`):** Photo upload hoti hai → Gemini Vision (`gemini-3-flash-preview`) INR repair cost, time, urgency aur parts JSON me deta hai.
2. **Emergency 30-Min Booking:** Normal price ka `1.5×` charge karke top 3 available emergency vendors ko Socket.io se turant alert bhejta hai.
3. **AMC / Subscription Plans (`/plans`):** Basic (₹999), Premium (₹1999), Family (₹2999). Booking par 1 credit use karke `₹0` free service milti hai.
4. **Before / After Photo Proof (`/bookings/:id`):** Vendor ko ImageKit par dono photos upload karni padti hain, uske bina `Completed` mark nahi hota (`400` validation). Customer interactive drag slider se compare karta hai.
5. **Smart Vendor Matching:** Formula: `Score = (Rating × 20) + (TotalJobs / 100) - (DistanceKm × 2) + (IsAvailable ? 10 : 0)`. Highest score vendor automatic pick hota hai.
6. **Seva Coins Wallet & Referral (`/wallet`):** Completed booking par Customer `+50` aur Vendor `+20` coins. Referral signup par dono ko `+100` coins. Checkout par max `20%` redeem (`1 coin = ₹1`).
7. **Free 5-Min Video Call:** Jitsi Meet se unique room link generate hota hai with live 5:00 countdown timer, khatam hote hi booking popup aata hai.
8. **Live GPS Tracking + ETA:** Vendor `Share Live GPS` dabata hai → Socket.io coordinates broadcast karta hai → Customer OpenStreetMap/Google Maps par moving `V` pin + ETA (`~X min away`) dekhta hai.

---

## 5. Top 15 Viva / Interview Questions & Simple Answers

1. **MERN stack kya hai?**
   MongoDB (database), Express.js (backend framework), React.js (frontend UI), Node.js (JavaScript runtime).
2. **JWT (JSON Web Token) kyun use kiya?**
   Stateless authentication ke liye — login ke baad server signed 24h token deta hai, aur har protected API call usse verify hoti hai.
3. **Password plain text me kyun nahi rakhte?**
   Security ke liye **Bcrypt (12 salt rounds)** se one-way hash karke MongoDB me store karte hain.
4. **Double-booking kaise roki?**
   MongoDB me `slotLockKey` (`vendorId_date_slot`) par **unique partial index** (`slotLockActive: true`) lagaya hai — agar 2 log ek hi microsecond me book karein to DB sirf 1 ko allow karega.
5. **Payment security kaise ensure ki (Razorpay)?**
   Server HMAC-SHA256 signature verify karta hai (`order_id|payment_id` with `RAZORPAY_KEY_SECRET`), aur webhook bhi `crypto.timingSafeEqual` se verify hota hai.
6. **Frontend ki jagah backend par price kyun calculate karte hain?**
   Taaki koi user browser Inspect Element se price `₹1` karke fraud na kar sake.
7. **Socket.io aur normal HTTP API me kya farq hai?**
   HTTP request-response hota hai (client poochta hai tab jawab milta hai). Socket.io two-way real-time hai — bina page refresh kiye chat, notifications aur live GPS update hote hain.
8. **Middleware kya hota hai?**
   Request aur controller ke beech ka function — jaise `protect` (login check), `authorize` (role check), aur `validate` (input check).
9. **Cloudinary ki jagah ImageKit kyun lagaya?**
   ImageKit ka REST API simple hai, free CDN URL fast hai (`ik.imagekit.io`), aur zero extra npm package lagta hai.
10. **Gemini Vision AI kaise kaam karta hai?**
    Image ko base64 me convert karke Google Gemini API ko prompt ke saath bhejte hain, jo structured JSON (problem, min/max price, time, urgency, parts) return karta hai.
11. **Redux Toolkit kyun use kiya?**
    Global state (logged-in user, notifications, services, bookings) ko poore app me cleanly share karne ke liye (prop drilling se bachne ke liye).
12. **MVC architecture kya hai?**
    Model (Mongoose schema), View (React UI), Controller (business logic). Code organized aur maintainable rehta hai.
13. **Role-Based Access Control (RBAC) kaise implement kiya?**
    Backend me `authorize('admin')` / `authorize('vendor')` middleware aur Frontend me `<ProtectedRoute roles={[...]}>`.
14. **Atomic Coin Deduction (`debitCoins`) kyun zaruri hai?**
    `findOneAndUpdate({ walletCoins: { $gte: num } }, { $inc: { walletCoins: -num } })` se ek saath 2 requests aane par bhi balance kabhi negative nahi jata.
15. **CORS kya hota hai?**
    Browser security rule jo batata hai ki `localhost:5173` frontend ko `localhost:5000` backend call karne ki permission hai ya nahi.
