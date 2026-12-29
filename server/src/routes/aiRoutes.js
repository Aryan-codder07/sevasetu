// ============================================================
// AI Estimator Routes (/api/ai/*)
// Photo upload -> Gemini Vision INR cost estimate + history
// ============================================================

const express = require('express');
const { estimateRepairCost, getEstimateHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

// Optional auth helper so HomePage visitors can test AI Price Estimator too
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return protect(req, res, (err) => {
      if (err) return next();
      return next();
    });
  }
  return next();
};

router.post('/estimate', optionalAuth, uploadImage.single('image'), estimateRepairCost);
router.get('/history', protect, getEstimateHistory);

module.exports = router;
