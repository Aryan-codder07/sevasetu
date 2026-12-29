// ============================================================
// AMC Subscription Plan Controller (controllers/planController.js)
// Monthly care plans list karta hai aur Razorpay (ya dev instant mode)
// se subscription activate karke credits grant karta hai.
// ============================================================

const crypto = require('crypto');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { getRazorpayClient, isRazorpayConfigured } = require('../config/razorpay');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/plans (Public)
const getPlans = asyncHandler(async (_req, res) => {
  const plans = await Plan.find({ isActive: true }).sort({ price: 1 });
  res.json({ success: true, plans });
});

// GET /api/plans/my (Protected)
const getMySubscriptions = asyncHandler(async (req, res) => {
  // Auto-mark expired subscriptions
  await Subscription.updateMany(
    { userId: req.user._id, status: 'active', expiryDate: { $lt: new Date() } },
    { status: 'expired' }
  );

  const subscriptions = await Subscription.find({ userId: req.user._id })
    .populate('planId')
    .sort({ createdAt: -1 });

  const activePlan =
    subscriptions.find((s) => s.status === 'active' && s.remainingCredits > 0) ||
    subscriptions.find((s) => s.status === 'active') ||
    null;

  res.json({ success: true, activePlan, subscriptions });
});

// POST /api/plans/subscribe (Create Razorpay order for AMC plan, or instant demo activation in test/dev)
const subscribePlan = asyncHandler(async (req, res) => {
  const { planId, mode = 'razorpay' } = req.body;
  const plan = await Plan.findById(planId);
  if (!plan || !plan.isActive) {
    throw new AppError('Subscription plan not found.', 404);
  }

  // Allow instant activation only when explicitly requested in non-production OR Razorpay keys missing
  if (mode === 'instant' && process.env.NODE_ENV !== 'production') {
    const expiryDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
    const sub = await Subscription.create({
      userId: req.user._id,
      planId: plan._id,
      planName: plan.name,
      totalCredits: plan.credits,
      remainingCredits: plan.credits,
      amountPaid: plan.price,
      status: 'active',
      startDate: new Date(),
      expiryDate,
      razorpayOrderId: `demo_order_${Date.now()}`,
      razorpayPaymentId: `demo_pay_${Date.now()}`,
    });
    return res.status(201).json({
      success: true,
      instantActivated: true,
      message: `${plan.name} plan activated with ${plan.credits} service credits!`,
      subscription: sub,
    });
  }

  if (!isRazorpayConfigured()) {
    throw new AppError('Razorpay is not configured. Use instant demo mode in development.', 503);
  }

  const razorpay = getRazorpayClient();
  const order = await razorpay.orders.create({
    amount: Math.round(plan.price * 100),
    currency: 'INR',
    receipt: `PLAN-${plan.slug.toUpperCase()}-${Date.now().toString().slice(-5)}`,
    notes: {
      planId: plan._id.toString(),
      planName: plan.name,
      userId: req.user._id.toString(),
    },
  });

  res.status(201).json({
    success: true,
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    },
    keyId: process.env.RAZORPAY_KEY_ID,
    plan,
  });
});

// POST /api/plans/verify (Verify Razorpay signature and activate AMC plan)
const verifyPlanPayment = asyncHandler(async (req, res) => {
  const { planId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!planId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Incomplete payment verification details.', 400);
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new AppError('RAZORPAY_KEY_SECRET is not configured.', 503);

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    throw new AppError('Subscription payment signature verification failed.', 400);
  }

  const plan = await Plan.findById(planId);
  if (!plan) throw new AppError('Plan not found.', 404);

  const expiryDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
  const sub = await Subscription.create({
    userId: req.user._id,
    planId: plan._id,
    planName: plan.name,
    totalCredits: plan.credits,
    remainingCredits: plan.credits,
    amountPaid: plan.price,
    status: 'active',
    startDate: new Date(),
    expiryDate,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  res.status(201).json({
    success: true,
    message: `${plan.name} plan activated! ${plan.credits} service credits added.`,
    subscription: sub,
  });
});

module.exports = {
  getPlans,
  getMySubscriptions,
  subscribePlan,
  verifyPlanPayment,
};
