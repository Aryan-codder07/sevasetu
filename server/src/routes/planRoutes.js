// ============================================================
// AMC Plan Routes (/api/plans/*)
// List monthly plans, view active credits, subscribe & verify payment
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  getPlans,
  getMySubscriptions,
  subscribePlan,
  verifyPlanPayment,
} = require('../controllers/planController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', getPlans);
router.get('/my', protect, getMySubscriptions);

router.post(
  '/subscribe',
  protect,
  [body('planId').isMongoId().withMessage('Valid planId is required.')],
  validate,
  subscribePlan
);

router.post(
  '/verify',
  protect,
  [
    body('planId').isMongoId().withMessage('Valid planId is required.'),
    body('razorpay_order_id').notEmpty(),
    body('razorpay_payment_id').notEmpty(),
    body('razorpay_signature').notEmpty(),
  ],
  validate,
  verifyPlanPayment
);

module.exports = router;
