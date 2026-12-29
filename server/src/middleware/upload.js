// ============================================================
// File Upload Middleware (middleware/upload.js)
// Multer file uploads ko RAM (memoryStorage) me buffer ke taur par
// pakadta hai, taaki hum seedha ImageKit CDN ya Gemini Vision API
// ko bhej sakein. Max file size: 5 MB.
// ============================================================

const multer = require('multer');
const { AppError } = require('./errorHandler');

// Files disk ki jagah memory buffer me aayengi (fast & cloud-friendly)
const storage = multer.memoryStorage();

// Sirf normal photos (JPG, PNG, WEBP) allow karta hai
const imageFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true); // File accepted
  } else {
    cb(new AppError('Only JPG, PNG, and WEBP image files are allowed.', 400), false);
  }
};

// Vendor KYC documents ke liye photos + PDF dono allow karta hai
const kycFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('KYC documents must be JPG, PNG, WEBP, or PDF files.', 400), false);
  }
};

// Service photos, profile avatars, Before/After proof & AI Estimator ke liye
const uploadImage = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

// Vendor KYC Aadhaar / ID & Address proof ke liye
const uploadKycDocs = multer({
  storage,
  fileFilter: kycFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

module.exports = {
  uploadImage,
  uploadKycDocs,
};
