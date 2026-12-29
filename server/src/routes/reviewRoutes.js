// ============================================================
// Review Routes (/api/reviews/*)
// Submit rating after completion + list service reviews
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const { createReview, getServiceReviews, getVendorReviews } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/service/:serviceId', getServiceReviews);
router.get('/vendor/:vendorId', getVendorReviews);

router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('bookingId').isMongoId().withMessage('Valid bookingId is required.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5 stars.'),
    body('comment').optional().trim().isLength({ max: 800 }).withMessage('Comment max 800 chars.'),
  ],
  validate,
  createReview
);

module.exports = router;
