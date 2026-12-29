// ============================================================
// Coupon Controller (controllers/couponController.js)
// Active coupons list karta hai aur checkout par promo code validate karta hai.
// ============================================================

const Coupon = require('../models/Coupon');
const { calculateCouponDiscount } = require('../utils/pricing');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// POST /api/coupons/validate
const validateCoupon = asyncHandler(async (req, res) => {
  const { code, orderAmount } = req.body;
  const amount = Number(orderAmount);
  if (!code || !Number.isFinite(amount) || amount <= 0) {
    throw new AppError('Valid coupon code and order amount are required.', 400);
  }

  const { coupon, discountAmount } = await calculateCouponDiscount({
    couponCode: code,
    baseAmount: amount,
  });

  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    discountAmount,
    finalAmount: Math.max(1, amount - discountAmount),
  });
});

// GET /api/coupons/active (public list of active offers)
const getActiveCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find({
    isActive: true,
    expiryDate: { $gt: new Date() },
    $expr: { $lt: ['$usedCount', '$usageLimit'] },
  })
    .select('code description discountType discountValue minOrderAmount maxDiscount expiryDate')
    .sort({ createdAt: -1 })
    .limit(6);

  res.json({ success: true, coupons });
});

module.exports = {
  validateCoupon,
  getActiveCoupons,
};
