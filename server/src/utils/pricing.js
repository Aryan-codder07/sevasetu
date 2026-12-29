// ============================================================
// Pricing, Coupon & Commission Calculator (utils/pricing.js)
// Rule: Har price calculation SERVER par hoti hai (frontend se trust nahi karte),
// taaki koi Inspect Element se price change na kar sake!
// Commission Rule: Admin = 10%, Vendor Payout = 90%
// ============================================================

const Coupon = require('../models/Coupon');
const { ADMIN_COMMISSION_RATE } = require('../config/constants');
const { AppError } = require('../middleware/errorHandler');

// Decimal values ko clean 2 digits (₹34.90) par round karta hai
const roundCurrency = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

// Coupon code valid hai ya nahi check karke discount amount calculate karta hai
const calculateCouponDiscount = async ({ couponCode, baseAmount }) => {
  if (!couponCode || !couponCode.trim()) {
    return { coupon: null, discountAmount: 0 };
  }

  const normalized = couponCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  // Saare safety checks ek-ek karke
  if (!coupon) {
    throw new AppError(`Coupon code "${normalized}" is invalid.`, 400);
  }
  if (!coupon.isActive) {
    throw new AppError(`Coupon "${normalized}" is no longer active.`, 400);
  }
  if (new Date(coupon.expiryDate) < new Date()) {
    throw new AppError(`Coupon "${normalized}" has expired.`, 400);
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new AppError(`Coupon "${normalized}" has reached its usage limit.`, 400);
  }
  if (baseAmount < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount} required for coupon "${normalized}".`,
      400
    );
  }

  // Flat discount (e.g. ₹50 off) ya Percentage discount (e.g. 15% off up to ₹200)
  let discount = 0;
  if (coupon.discountType === 'flat') {
    discount = coupon.discountValue;
  } else {
    discount = (baseAmount * coupon.discountValue) / 100;
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  }

  // Final total kam se kam ₹1 rakhte hain taaki Razorpay order valid rahe
  const maxAllowedDiscount = Math.max(0, baseAmount - 1);
  discount = roundCurrency(Math.min(discount, maxAllowedDiscount));

  return { coupon, discountAmount: discount };
};

// Final booking amount + Admin 10% commission + Vendor 90% payout calculate karta hai
const calculateBookingPricing = async ({ baseAmount, couponCode }) => {
  const cleanBase = roundCurrency(baseAmount);
  const { coupon, discountAmount } = await calculateCouponDiscount({
    couponCode,
    baseAmount: cleanBase,
  });

  const totalAmount = roundCurrency(cleanBase - discountAmount);
  const commissionRate = ADMIN_COMMISSION_RATE; // default 0.10 (10%)
  const commissionAmount = roundCurrency(totalAmount * commissionRate);
  const vendorPayoutAmount = roundCurrency(totalAmount - commissionAmount);

  return {
    baseAmount: cleanBase,
    discountAmount,
    coupon,
    couponCode: coupon ? coupon.code : null,
    totalAmount,
    commissionRate,
    commissionAmount,
    vendorPayoutAmount,
  };
};

module.exports = {
  roundCurrency,
  calculateCouponDiscount,
  calculateBookingPricing,
};
