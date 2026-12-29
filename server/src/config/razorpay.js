// ============================================================
// Razorpay Payment Client (config/razorpay.js)
// Ye file Razorpay SDK client ko safely initialize karti hai.
// Saari payments 100% Admin ke Razorpay merchant account me aati hain.
// ============================================================

const Razorpay = require('razorpay');
const { AppError } = require('../middleware/errorHandler');

// Ek hi Razorpay instance banakar reuse karte hain (Singleton pattern)
let razorpayInstance = null;

// Check karta hai ki .env me Razorpay Key ID aur Key Secret dono set hain ya nahi
const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

// Ready-to-use Razorpay client return karta hai (orders create / refund ke liye)
const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw new AppError(
      'Razorpay is not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.',
      503
    );
  }

  // Agar pehle se nahi bana, to ek baar create kar lo
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  return razorpayInstance;
};

module.exports = {
  getRazorpayClient,
  isRazorpayConfigured,
};
