// ============================================================
// Auth Routes (/api/auth/*)
// Register, Password Login, Gmail OTP Login, Forgot/Reset Password & /me
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  sendLoginOtp,
  verifyLoginOtp,
  getMe,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('phone')
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Valid 10-digit Indian mobile number is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role').optional().isIn(['customer', 'vendor']).withMessage('Role must be customer or vendor.'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [body('password').notEmpty().withMessage('Password is required.')],
  validate,
  login
);

router.post(
  '/login-otp/send',
  [body('identifier').isEmail().withMessage('Valid registered email address is required.')],
  validate,
  sendLoginOtp
);

router.post(
  '/login-otp/verify',
  [
    body('identifier').isEmail().withMessage('Valid registered email address is required.'),
    body('otp')
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('Valid 6-digit OTP is required.'),
  ],
  validate,
  verifyLoginOtp
);

router.get('/me', protect, getMe);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required.')],
  validate,
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('otp').trim().isLength({ min: 6, max: 6 }).withMessage('6-digit OTP is required.'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters.'),
  ],
  validate,
  resetPassword
);

module.exports = router;
