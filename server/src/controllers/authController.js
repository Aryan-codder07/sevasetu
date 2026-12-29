// ============================================================
// Auth Controller (controllers/authController.js)
// Login, Register (+ referral bonus +100 coins), Gmail OTP Login,
// Forgot Password OTP, aur Current User (/me) logic handle karta hai.
// ============================================================

const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');
const { awardCoins } = require('../utils/wallet');
const {
  sendOtpEmail,
  sendLoginOtpEmail,
  sendWelcomeEmail,
  sendLoginAlertEmail,
} = require('../config/mailer');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const maskEmail = (email) => {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return email;
  const visible = local.length <= 2 ? local[0] || '' : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
};

// POST /api/auth/register (FR1)
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, address, locality, businessName, referralCode } = req.body;

  // Prevent privilege escalation to admin via public signup
  const safeRole = role === 'vendor' ? 'vendor' : 'customer';

  const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
  if (existing) {
    throw new AppError(
      existing.email === email.toLowerCase()
        ? 'An account with this email already exists.'
        : 'An account with this phone number already exists.',
      409
    );
  }

  const userData = {
    name,
    email: email.toLowerCase(),
    phone,
    password,
    role: safeRole,
    address: address || '',
    locality: locality || 'Delhi',
  };

  if (safeRole === 'vendor') {
    userData.vendorProfile = {
      businessName: businessName || name,
      serviceAreas: [locality || 'Delhi'],
      kycStatus: 'not_submitted',
    };
  }

  const user = await User.create(userData);

  // Optional referral code bonus (+100 Seva Coins to BOTH users!)
  if (referralCode && String(referralCode).trim()) {
    const cleanRef = String(referralCode).trim().toUpperCase();
    const referrer = await User.findOne({ referralCode: cleanRef, _id: { $ne: user._id } });
    if (referrer) {
      user.referredBy = referrer._id;
      await user.save({ validateBeforeSave: false });
      await awardCoins({
        userId: user._id,
        amount: 100,
        reason: `Signup referral bonus (${cleanRef})`,
        source: 'referral',
      });
      await awardCoins({
        userId: referrer._id,
        amount: 100,
        reason: `Referral reward — ${user.name} signed up with your code!`,
        source: 'referral',
      });
      user.walletCoins = (user.walletCoins || 0) + 100;
    }
  }

  const token = signToken(user);

  // Send Welcome Email (non-blocking)
  void sendWelcomeEmail({
    to: user.email,
    name: user.name,
    role: user.role,
    locality: user.locality,
    businessName: user.vendorProfile?.businessName,
  });

  res.status(201).json({
    success: true,
    message:
      safeRole === 'vendor'
        ? 'Vendor account created! Please submit your KYC documents for Admin approval.'
        : 'Registration successful! Welcome to SevaSetu.',
    token,
    user,
  });
});

// POST /api/auth/login (FR2)
const login = asyncHandler(async (req, res) => {
  const { identifier, email, password } = req.body;
  const loginValue = String(identifier || email || '').trim().toLowerCase();

  if (!loginValue || !password) {
    throw new AppError('Please provide email/phone and password.', 400);
  }

  const user = await User.findOne({
    $or: [{ email: loginValue }, { phone: loginValue }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid credentials. Please check your email/phone and password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact SevaSetu support.', 403);
  }

  const token = signToken(user);

  // Send Login Alert Email (non-blocking)
  void sendLoginAlertEmail({
    to: user.email,
    name: user.name,
    role: user.role,
    method: 'Password',
    ip: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '',
    userAgent: req.headers['user-agent'] || '',
  });

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toJSON(),
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// POST /api/auth/forgot-password (FR4)
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email }).select('+resetOtpHash +resetOtpExpires +resetOtpAttempts');

  if (!user) {
    // Return uniform response to prevent user enumeration
    return res.json({
      success: true,
      message: 'If an account exists with this email, a 6-digit OTP has been sent.',
    });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  user.resetOtpHash = hashOtp(otp);
  user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  user.resetOtpAttempts = 0;
  await user.save({ validateBeforeSave: false });

  const mailResult = await sendOtpEmail({ to: user.email, name: user.name, otp });

  return res.json({
    success: true,
    message: mailResult?.isEthereal
      ? 'OTP sent to Ethereal test inbox (dev mode). Open the preview link to view your OTP email.'
      : 'OTP sent to your registered email address. Valid for 10 minutes.',
    ...(mailResult?.previewUrl ? { devPreviewUrl: mailResult.previewUrl } : {}),
  });
});

// POST /api/auth/reset-password (FR4)
const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();
  const newPassword = String(req.body.newPassword || '');

  const user = await User.findOne({ email }).select(
    '+password +resetOtpHash +resetOtpExpires +resetOtpAttempts'
  );

  if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
    throw new AppError('Invalid or expired OTP request. Please request a new OTP.', 400);
  }

  if (user.resetOtpExpires < new Date()) {
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError('OTP has expired. Please request a new one.', 400);
  }

  if (user.resetOtpAttempts >= 5) {
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Too many invalid OTP attempts. Please request a new OTP.', 429);
  }

  if (hashOtp(otp) !== user.resetOtpHash) {
    user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Incorrect OTP. Please try again.', 400);
  }

  user.password = newPassword;
  user.resetOtpHash = undefined;
  user.resetOtpExpires = undefined;
  user.resetOtpAttempts = 0;
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successfully. You can now log in with your new password.',
  });
});

// POST /api/auth/login-otp/send (Passwordless Gmail OTP login for Customer, Vendor & Admin)
const sendLoginOtp = asyncHandler(async (req, res) => {
  const rawEmail = String(req.body.identifier || req.body.email || '').trim().toLowerCase();

  if (!rawEmail || !/^\S+@\S+\.\S+$/.test(rawEmail)) {
    throw new AppError('Please enter a valid registered email address.', 400);
  }

  const user = await User.findOne({ email: rawEmail }).select(
    '+loginOtpHash +loginOtpExpires +loginOtpAttempts +loginOtpSentAt'
  );

  if (!user) {
    // Return uniform message to prevent user enumeration
    return res.json({
      success: true,
      maskedTarget: maskEmail(rawEmail),
      message: 'If an account exists with this email, a 6-digit login OTP has been sent to your Gmail.',
    });
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact SevaSetu support.', 403);
  }

  // 30-second cooldown between resend requests
  if (user.loginOtpSentAt && Date.now() - user.loginOtpSentAt.getTime() < 30 * 1000) {
    const waitSec = Math.ceil((30 * 1000 - (Date.now() - user.loginOtpSentAt.getTime())) / 1000);
    throw new AppError(`Please wait ${waitSec}s before requesting another OTP.`, 429);
  }

  const otp = String(crypto.randomInt(100000, 999999));
  user.loginOtpHash = hashOtp(otp);
  user.loginOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  user.loginOtpAttempts = 0;
  user.loginOtpSentAt = new Date();
  await user.save({ validateBeforeSave: false });

  const mailResult = await sendLoginOtpEmail({
    to: user.email,
    name: user.name,
    role: user.role,
    otp,
  });

  return res.json({
    success: true,
    maskedTarget: maskEmail(user.email),
    message: mailResult?.isEthereal
      ? `OTP sent to Ethereal test inbox for ${maskEmail(user.email)} (dev mode).`
      : `A 6-digit login OTP has been sent to ${maskEmail(user.email)}. Valid for 10 minutes.`,
    ...(mailResult?.previewUrl ? { devPreviewUrl: mailResult.previewUrl } : {}),
  });
});

// POST /api/auth/login-otp/verify (Verify Gmail OTP and issue JWT)
const verifyLoginOtp = asyncHandler(async (req, res) => {
  const rawEmail = String(req.body.identifier || req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();

  if (!rawEmail || !/^\S+@\S+\.\S+$/.test(rawEmail) || !/^\d{6}$/.test(otp)) {
    throw new AppError('Please provide your registered email and a valid 6-digit OTP.', 400);
  }

  const user = await User.findOne({ email: rawEmail }).select(
    '+loginOtpHash +loginOtpExpires +loginOtpAttempts +loginOtpSentAt'
  );

  if (!user || !user.loginOtpHash || !user.loginOtpExpires) {
    throw new AppError('Invalid or expired login OTP. Please request a new OTP.', 400);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact SevaSetu support.', 403);
  }

  if (user.loginOtpExpires < new Date()) {
    user.loginOtpHash = undefined;
    user.loginOtpExpires = undefined;
    user.loginOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Login OTP has expired. Please request a new one.', 400);
  }

  if (user.loginOtpAttempts >= 5) {
    user.loginOtpHash = undefined;
    user.loginOtpExpires = undefined;
    user.loginOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Too many invalid OTP attempts. Please request a new OTP.', 429);
  }

  if (hashOtp(otp) !== user.loginOtpHash) {
    user.loginOtpAttempts = (user.loginOtpAttempts || 0) + 1;
    await user.save({ validateBeforeSave: false });
    throw new AppError('Incorrect OTP. Please try again.', 400);
  }

  user.loginOtpHash = undefined;
  user.loginOtpExpires = undefined;
  user.loginOtpAttempts = 0;
  user.loginOtpSentAt = undefined;
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  // Non-blocking login alert email
  void sendLoginAlertEmail({
    to: user.email,
    name: user.name,
    role: user.role,
    method: 'Gmail OTP',
    ip: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '',
    userAgent: req.headers['user-agent'] || '',
  });

  res.json({
    success: true,
    message: 'Logged in successfully via OTP!',
    token,
    user: user.toJSON(),
  });
});

module.exports = {
  register,
  login,
  sendLoginOtp,
  verifyLoginOtp,
  getMe,
  forgotPassword,
  resetPassword,
};
