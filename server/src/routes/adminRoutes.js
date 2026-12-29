// ============================================================
// Admin Routes (/api/admin/*)
// Protected strictly by protect + authorize('admin')
// Analytics, KYC queue, users, bookings & coupon CRUD
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  getAnalytics,
  getAllUsers,
  toggleUserActive,
  getVendorKycList,
  reviewVendorKyc,
  getAllCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  getAllBookings,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-active', toggleUserActive);

router.get('/vendors/kyc', getVendorKycList);
router.put(
  '/vendors/:id/kyc',
  [body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject.')],
  validate,
  reviewVendorKyc
);

router.get('/bookings', getAllBookings);

router.get('/coupons', getAllCoupons);
router.post(
  '/coupons',
  [
    body('code').trim().isLength({ min: 3, max: 24 }).withMessage('Coupon code must be 3-24 characters.'),
    body('discountType').isIn(['flat', 'percent']).withMessage('discountType must be flat or percent.'),
    body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be positive.'),
    body('expiryDate').isISO8601().withMessage('Valid expiry date is required.'),
  ],
  validate,
  createCoupon
);
router.put('/coupons/:id/toggle', toggleCoupon);
router.delete('/coupons/:id', deleteCoupon);

module.exports = router;
