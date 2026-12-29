// ============================================================
// Seva Coins Wallet Helper (utils/wallet.js)
// Ye helper coins safely add (credit) aur cut (debit) karta hai.
// Har change WalletTransaction collection me history ke taur par save hota hai.
//   - Booking complete: Customer +50 coins, Vendor +20 coins
//   - Referral signup:  Dono ko +100 coins
//   - Checkout redeem:  Max 20% of order total (1 coin = ₹1)
// ============================================================

const User = require('../models/User');
const WalletTransaction = require('../models/WalletTransaction');

// User ke wallet me coins add karta hai aur transaction record save karta hai
const awardCoins = async ({ userId, amount, reason, source = 'bonus', bookingId = null }) => {
  const num = Math.max(0, Math.floor(Number(amount) || 0));
  if (!userId || num <= 0) return null;

  // $inc MongoDB operator balance ko safely badhata hai
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { walletCoins: num } },
    { new: true }
  ).select('walletCoins name email');

  if (!user) return null;

  const tx = await WalletTransaction.create({
    userId,
    type: 'credit',
    amount: num,
    reason,
    source,
    bookingId,
    balanceAfter: user.walletCoins,
  });

  return { user, transaction: tx };
};

// User ke wallet se coins deduct karta hai (atomic check: balance negative nahi ja sakta!)
const debitCoins = async ({ userId, amount, reason, source = 'redemption', bookingId = null }) => {
  const num = Math.max(0, Math.floor(Number(amount) || 0));
  if (!userId || num <= 0) return null;

  // Sirf tabhi deduct karo jab current walletCoins >= num ho
  const user = await User.findOneAndUpdate(
    { _id: userId, walletCoins: { $gte: num } },
    { $inc: { walletCoins: -num } },
    { new: true }
  ).select('walletCoins name email');

  if (!user) return null;

  const tx = await WalletTransaction.create({
    userId,
    type: 'debit',
    amount: num,
    reason,
    source,
    bookingId,
    balanceAfter: user.walletCoins,
  });

  return { user, transaction: tx };
};

// Calculate karta hai ki ek booking me maximum kitne coins use ho sakte hain (max 20% rule)
const calculateMaxCoinRedemption = (orderAmount, userBalance = 0) => {
  const maxAllowedByPercent = Math.floor(Math.max(0, Number(orderAmount) || 0) * 0.2);
  const safeBalance = Math.max(0, Math.floor(Number(userBalance) || 0));
  return Math.min(maxAllowedByPercent, safeBalance);
};

module.exports = {
  awardCoins,
  debitCoins,
  calculateMaxCoinRedemption,
};
