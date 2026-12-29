// ============================================================
// Coupon Routes (/api/coupons/*)
// Public active coupons + validate promo code against order total
// ============================================================

const express = require('express');
const { validateCoupon, getActiveCoupons } = require('../controllers/couponController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/active', getActiveCoupons);
router.post('/validate', protect, validateCoupon);

module.exports = router;
