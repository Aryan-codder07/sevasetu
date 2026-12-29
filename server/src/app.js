// ============================================================
// Express App Setup (src/app.js)
// Yahan saare security headers, CORS, rate limiters, Swagger Docs
// aur sabhi API routes (/api/...) Express app se connect hote hain.
// ============================================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const {
  SERVICE_CATEGORIES,
  INDIA_CITIES,
  DEHRADUN_LOCALITIES,
  TIME_SLOTS,
  BOOKING_STATUSES,
  ADMIN_COMMISSION_RATE,
  BOOKING_ACCEPT_TIMEOUT_MINUTES,
} = require('./config/constants');
const {
  isImageKitConfigured,
  isCloudinaryConfigured,
  getUploadProvider,
  UPLOADS_ROOT,
} = require('./config/cloudinary');
const { isRazorpayConfigured } = require('./config/razorpay');
const { isMailerConfigured } = require('./config/mailer');
const { isGeminiConfigured } = require('./utils/gemini');
const { applyReferralCode } = require('./controllers/walletController');
const { protect } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const openApiSpec = require('./docs/openapi');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const chatRoutes = require('./routes/chatRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const couponRoutes = require('./routes/couponRoutes');
const adminRoutes = require('./routes/adminRoutes');
const contactRoutes = require('./routes/contactRoutes');
const aiRoutes = require('./routes/aiRoutes');
const planRoutes = require('./routes/planRoutes');
const walletRoutes = require('./routes/walletRoutes');
const videoRoutes = require('./routes/videoRoutes');

const app = express();

// Security headers
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

// Rate limiting: spam / brute-force attacks se server ko bachata hai
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down and try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again in 15 minutes.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/login-otp/send', authLimiter);
app.use('/api/auth/login-otp/verify', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Request body JSON parser (Razorpay webhook ke signature check ke liye rawBody save karte hain)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/payment/webhook')) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// OpenAPI JSON & Interactive Swagger UI (for viva / developer demos)
app.get('/api/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

app.get(
  '/api/docs',
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
      imgSrc: ["'self'", 'data:', 'https://unpkg.com'],
      connectSrc: ["'self'"],
    },
  }),
  (_req, res) => {
    res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>SevaSetu API Docs (Swagger UI)</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body style="margin:0;">
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: '/api/openapi.json',
          dom_id: '#swagger-ui',
          persistAuthorization: true
        });
      };
    </script>
  </body>
</html>`);
  }
);

// Health check & platform metadata
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'SevaSetu API',
    city: 'All India',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/meta', (_req, res) => {
  res.json({
    success: true,
    scope: 'All India',
    categories: SERVICE_CATEGORIES,
    cities: INDIA_CITIES,
    localities: DEHRADUN_LOCALITIES,
    timeSlots: TIME_SLOTS,
    bookingStatuses: BOOKING_STATUSES,
    commissionRate: ADMIN_COMMISSION_RATE,
    bookingAcceptTimeoutMinutes: BOOKING_ACCEPT_TIMEOUT_MINUTES,
    integrations: {
      razorpay: isRazorpayConfigured(),
      razorpayWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      imagekit: isImageKitConfigured(),
      cloudinary: isCloudinaryConfigured(),
      uploadProvider: getUploadProvider(),
      smtp: isMailerConfigured(),
      smtpMode: isMailerConfigured()
        ? 'custom'
        : process.env.NODE_ENV !== 'production'
        ? 'ethereal-dev'
        : 'disabled',
      gemini: isGeminiConfigured(),
    },
  });
});

// Serve local fallback uploads when Cloudinary keys are not configured in dev
app.use('/uploads', express.static(UPLOADS_ROOT));

// Core SRS API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/contact', contactRoutes);

// Advanced WOW Feature Routes
app.use('/api/ai', aiRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/wallet', walletRoutes);
app.post('/api/referral/apply', protect, applyReferralCode);
app.use('/api/video', videoRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
