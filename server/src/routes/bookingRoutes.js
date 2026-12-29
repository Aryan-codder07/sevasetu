// ============================================================
// Booking Routes (/api/bookings/*)
// Availability, Smart Match, Emergency 30m, Create, Proof Upload & Status
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  getSlotAvailability,
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  getVendorEarnings,
  matchBestVendor,
  createEmergencyBooking,
  uploadBookingProof,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { BOOKING_STATUSES, PAYMENT_METHODS } = require('../config/constants');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/availability', getSlotAvailability);
router.post('/match-vendor', protect, matchBestVendor);
router.post('/emergency', protect, authorize('customer'), createEmergencyBooking);
router.get('/my', protect, getMyBookings);
router.get('/vendor/earnings', protect, authorize('vendor'), getVendorEarnings);
router.get('/:id', protect, getBookingById);

router.post(
  '/:id/upload-proof',
  protect,
  authorize('vendor', 'admin'),
  uploadImage.fields([
    { name: 'beforeImage', maxCount: 1 },
    { name: 'afterImage', maxCount: 1 },
  ]),
  uploadBookingProof
);

router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('serviceId').isMongoId().withMessage('Valid serviceId is required.'),
    body('date')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Date must be in YYYY-MM-DD format.'),
    body('slot').notEmpty().withMessage('Time slot is required.'),
    body('address').trim().isLength({ min: 5 }).withMessage('Complete address is required.'),
    body('locality').trim().notEmpty().withMessage('City / locality is required.'),
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Payment method must be razorpay or cod.'),
  ],
  validate,
  createBooking
);

router.put(
  '/:id/status',
  protect,
  [body('status').isIn(BOOKING_STATUSES).withMessage('Invalid booking status.')],
  validate,
  updateBookingStatus
);

module.exports = router;
