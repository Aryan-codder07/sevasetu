// ============================================================
// Seva Coins Wallet & Referral Controller (controllers/walletController.js)
// Coins balance, transaction passbook, max 20% redemption preview,
// aur friend referral code bonus (+100 coins to BOTH users!).
// ============================================================

const User = require('../models/User');
const WalletTransaction = require('../models/WalletTransaction');
const { awardCoins, calculateMaxCoinRedemption } = require('../utils/wallet');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/wallet (WOW Feature 6 — Seva Coins Wallet & Referral Code)
const getWallet = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('name walletCoins referralCode referredBy');
  if (!user) throw new AppError('User not found.', 404);

  // Backfill referralCode for older accounts created before wallet feature
  if (!user.referralCode) {
    const prefix = String(user.name || 'SEVA')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 5) || 'SEVA';
    user.referralCode = `${prefix}${Math.floor(100 + Math.random() * 900)}`;
    await user.save({ validateBeforeSave: false });
  }

  const transactions = await WalletTransaction.find({ userId: req.user._id })
    .populate('bookingId', 'bookingNumber')
    .sort({ createdAt: -1 })
    .limit(50);

  const referralsCount = await User.countDocuments({ referredBy: req.user._id });

  res.json({
    success: true,
    walletCoins: user.walletCoins || 0,
    referralCode: user.referralCode,
    hasUsedReferral: Boolean(user.referredBy),
    referralsCount,
    transactions,
  });
});

// POST /api/wallet/redeem (Preview valid max coin discount — actual deduction happens atomically on booking)
const previewCoinRedemption = asyncHandler(async (req, res) => {
  const orderAmount = Number(req.body.orderAmount || 0);
  const requestedCoins = Math.max(0, Math.floor(Number(req.body.coins || 0)));

  if (!Number.isFinite(orderAmount) || orderAmount <= 0) {
    throw new AppError('Valid orderAmount is required.', 400);
  }

  const user = await User.findById(req.user._id).select('walletCoins');
  const maxUsable = calculateMaxCoinRedemption(orderAmount, user?.walletCoins || 0);
  const coinsToUse = requestedCoins > 0 ? Math.min(requestedCoins, maxUsable) : maxUsable;

  res.json({
    success: true,
    walletCoins: user?.walletCoins || 0,
    maxUsable,
    coinsApplied: coinsToUse,
    discountAmount: coinsToUse, // 1 coin = ₹1
    finalAmount: Math.max(0, Math.round((orderAmount - coinsToUse) * 100) / 100),
    rule: 'Maximum 20% of booking total can be paid with Seva Coins (1 coin = ₹1).',
  });
});

// POST /api/referral/apply (Apply referral code -> both referrer & user get 100 coins!)
const applyReferralCode = asyncHandler(async (req, res) => {
  const code = String(req.body.referralCode || '').trim().toUpperCase();
  if (!code) {
    throw new AppError('Please enter a referral code.', 400);
  }

  const currentUser = await User.findById(req.user._id);
  if (!currentUser) throw new AppError('User not found.', 404);
  if (currentUser.referredBy) {
    throw new AppError('You have already applied a referral code on this account.', 400);
  }
  if (currentUser.referralCode === code) {
    throw new AppError('You cannot use your own referral code.', 400);
  }

  const referrer = await User.findOne({ referralCode: code });
  if (!referrer) {
    throw new AppError('Invalid referral code. Please check and try again.', 404);
  }

  currentUser.referredBy = referrer._id;
  await currentUser.save({ validateBeforeSave: false });

  await awardCoins({
    userId: currentUser._id,
    amount: 100,
    reason: `Referral bonus using code ${code}`,
    source: 'referral',
  });

  await awardCoins({
    userId: referrer._id,
    amount: 100,
    reason: `Referral reward — ${currentUser.name} joined with your code!`,
    source: 'referral',
  });

  const updated = await User.findById(currentUser._id).select('walletCoins referralCode');

  res.json({
    success: true,
    message: 'Referral applied! Both you and your friend received 100 Seva Coins (₹100).',
    walletCoins: updated.walletCoins,
  });
});

module.exports = {
  getWallet,
  previewCoinRedemption,
  applyReferralCode,
};
