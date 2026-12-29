// ============================================================
// Payment Routes (/api/payment/*)
// Razorpay order, verify, webhook, failure refund, my payments & PDF invoice
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  reportPaymentFailure,
  downloadInvoice,
  getMyPayments,
  handleRazorpayWebhook,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Server-to-server Razorpay webhook (no JWT; secured by HMAC signature)
router.post('/webhook', handleRazorpayWebhook);

router.get('/my', protect, getMyPayments);

router.post(
  '/create-order',
  protect,
  authorize('customer'),
  [body('bookingId').isMongoId().withMessage('Valid bookingId is required.')],
  validate,
  createRazorpayOrder
);

router.post(
  '/verify',
  protect,
  authorize('customer'),
  [
    body('bookingId').isMongoId().withMessage('Valid bookingId is required.'),
    body('razorpay_order_id').notEmpty().withMessage('razorpay_order_id is required.'),
    body('razorpay_payment_id').notEmpty().withMessage('razorpay_payment_id is required.'),
    body('razorpay_signature').notEmpty().withMessage('razorpay_signature is required.'),
  ],
  validate,
  verifyRazorpayPayment
);

router.post('/failed', protect, authorize('customer'), reportPaymentFailure);
router.get('/:bookingId/invoice', protect, downloadInvoice);

module.exports = router;
