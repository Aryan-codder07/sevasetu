// ============================================================
// User Routes (/api/users/*)
// Profile update, Vendor Availability ON/OFF & KYC document upload
// ============================================================

const express = require('express');
const { updateProfile, submitKyc, updateAvailability } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage, uploadKycDocs } = require('../middleware/upload');

const router = express.Router();

router.put('/profile', protect, uploadImage.single('profileImage'), updateProfile);
router.put('/availability', protect, authorize('vendor'), updateAvailability);

router.post(
  '/kyc',
  protect,
  authorize('vendor'),
  uploadKycDocs.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
  ]),
  submitKyc
);

module.exports = router;
