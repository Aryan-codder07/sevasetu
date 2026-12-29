// ============================================================
// Wallet & Referral Routes (/api/wallet/*)
// Seva Coins balance, redemption preview & apply referral code
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  getWallet,
  previewCoinRedemption,
  applyReferralCode,
} = require('../controllers/walletController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', protect, getWallet);

router.post(
  '/redeem',
  protect,
  [body('orderAmount').isFloat({ min: 1 }).withMessage('Valid orderAmount is required.')],
  validate,
  previewCoinRedemption
);

router.post(
  '/referral/apply',
  protect,
  [body('referralCode').trim().isLength({ min: 3 }).withMessage('Valid referral code is required.')],
  validate,
  applyReferralCode
);

module.exports = router;
