// ============================================================
// Global Error Handler Middleware (middleware/errorHandler.js)
// Poore backend me kahin bhi error aaye, ye file usko pakad kar
// frontend ko ek clean, readable JSON response bhejti hai.
// ============================================================

// Custom Error class jisme hum HTTP status code (400, 401, 403, 404, 409) bhi bhej sakte hain
class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true; // Known user/business error
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Jab koi galat API URL call ho (e.g. /api/unknown) -> 404 error
const notFound = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Main Express Error Handler (4 parameters hone zaruri hain!)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  // MongoDB galat ID format (CastError)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate record error (code 11000) — e.g. same email ya already booked slot
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    statusCode = 409;
    if (field === 'slotLockKey') {
      message = 'This time slot is already booked. Please choose another slot.';
    } else if (field === 'bookingId') {
      message = 'A review or record already exists for this booking.';
    } else {
      message = `An account or record with this ${field} already exists.`;
    }
  }

  // Mongoose Schema validation error (required / min / max fail hone par)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const msgs = Object.values(err.errors).map((e) => e.message);
    message = msgs[0] || 'Validation error';
    errors = msgs;
  }

  // JWT fake ya tampered token error
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please log in again.';
  }
  // JWT 24-hour expire ho jane par
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired (24h limit). Please log in again.';
  }

  // Multer file upload size 5 MB se zyada hone par
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File size exceeds the 5 MB limit.';
  }

  // Development mode me server terminal par full error print karo
  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  // Frontend ko standardized JSON error response bhejo
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

// async/await controllers me baar-baar try/catch likhne se bachata hai
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = {
  AppError,
  notFound,
  errorHandler,
  asyncHandler,
};
