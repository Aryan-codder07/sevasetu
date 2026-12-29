// ============================================================
// Payment Controller (controllers/paymentController.js)
// Razorpay order creation, HMAC-SHA256 signature verification,
// server-to-server Webhook, failure auto-refund, aur PDF invoice download.
// Saari payments 100% Admin ke merchant account me collect hoti hain.
// ============================================================

const crypto = require('crypto');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { getRazorpayClient, isRazorpayConfigured } = require('../config/razorpay');
const { generateInvoicePdf } = require('../utils/invoice');
const { sendPaymentEmail } = require('../config/mailer');
const { emitBookingStatus, emitNotification } = require('../socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// POST /api/payment/create-order (FR16)
const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to pay for this booking.', 403);
  }
  if (booking.status === 'Cancelled') {
    throw new AppError('Cannot pay for a cancelled booking.', 400);
  }
  if (booking.paymentStatus === 'paid') {
    throw new AppError('This booking is already paid.', 400);
  }

  const razorpay = getRazorpayClient();
  const amountPaise = Math.round(booking.totalAmount * 100);

  const order = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: booking.bookingNumber,
    notes: {
      bookingId: booking._id.toString(),
      bookingNumber: booking.bookingNumber,
      customerId: req.user._id.toString(),
    },
  });

  const payment = await Payment.findOneAndUpdate(
    { bookingId: booking._id, method: 'razorpay' },
    {
      bookingId: booking._id,
      customerId: booking.customerId,
      vendorId: booking.vendorId,
      razorpayOrderId: order.id,
      amount: booking.totalAmount,
      currency: 'INR',
      commissionAmount: booking.commissionAmount,
      vendorPayoutAmount: booking.vendorPayoutAmount,
      method: 'razorpay',
      status: 'pending',
    },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    order: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    },
    keyId: process.env.RAZORPAY_KEY_ID,
    paymentId: payment._id,
    booking: {
      id: booking._id,
      bookingNumber: booking.bookingNumber,
      totalAmount: booking.totalAmount,
    },
  });
});

// POST /api/payment/verify (FR16, FR18)
const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Incomplete Razorpay payment verification data.', 400);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('Unauthorized payment verification.', 403);
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new AppError('RAZORPAY_KEY_SECRET is not configured.', 503);
  }

  const generatedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (generatedSignature !== razorpay_signature) {
    await Payment.findOneAndUpdate(
      { bookingId: booking._id, razorpayOrderId: razorpay_order_id },
      { status: 'failed', failureReason: 'Signature mismatch verification failed' }
    );
    booking.paymentStatus = 'failed';
    await booking.save();
    throw new AppError('Payment signature verification failed.', 400);
  }

  // Optionally fetch payment method channel (upi / card / netbanking) without storing card numbers
  let paymentChannel = 'razorpay';
  if (isRazorpayConfigured()) {
    try {
      const rpPayment = await getRazorpayClient().payments.fetch(razorpay_payment_id);
      if (rpPayment?.method) paymentChannel = rpPayment.method;
    } catch {
      // keep default channel
    }
  }

  const invoiceNumber = `INV-${booking.bookingNumber}`;

  const payment = await Payment.findOneAndUpdate(
    { bookingId: booking._id, razorpayOrderId: razorpay_order_id },
    {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      paymentChannel,
      invoiceNumber,
      status: 'paid',
      paidAt: new Date(),
      failureReason: '',
    },
    { new: true }
  );

  // If booking got cancelled right while customer was paying, trigger auto-refund (NFR Reliability)
  if (booking.status === 'Cancelled') {
    const razorpay = getRazorpayClient();
    const refund = await razorpay.payments.refund(razorpay_payment_id, {
      amount: Math.round(booking.totalAmount * 100),
      notes: { reason: 'Booking cancelled before payment confirmation' },
    });
    payment.status = 'refunded';
    payment.refundId = refund.id;
    payment.refundStatus = 'processed';
    payment.refundAmount = booking.totalAmount;
    payment.refundReason = 'Auto-refund: booking was cancelled during payment';
    payment.refundedAt = new Date();
    await payment.save();
    booking.paymentStatus = 'refunded';
    await booking.save();

    const populatedRefundBooking = await Booking.findById(booking._id).populate('customerId', 'name email');
    void sendPaymentEmail({
      to: populatedRefundBooking?.customerId?.email,
      name: populatedRefundBooking?.customerId?.name,
      subject: `[SevaSetu] Auto-Refund Processed — ${booking.bookingNumber}`,
      badge: 'Auto-Refund',
      badgeColor: '#0284c7',
      title: `₹${booking.totalAmount} Refund Initiated`,
      message: `Booking ${booking.bookingNumber} was cancelled while payment completed, so an automatic refund has been initiated.`,
      bookingId: booking._id,
      bookingNumber: booking.bookingNumber,
      amount: booking.totalAmount,
      refundId: refund.id,
    });

    return res.json({
      success: true,
      refunded: true,
      message: 'Booking was cancelled during payment; an automatic refund has been initiated.',
      payment,
      booking,
    });
  }

  booking.paymentStatus = 'paid';
  booking.paymentMethod = 'razorpay';
  booking.statusHistory.push({
    status: booking.status,
    updatedBy: 'customer',
    note: `Online payment received (${paymentChannel.toUpperCase()}) - Invoice ${invoiceNumber}`,
    timestamp: new Date(),
  });
  await booking.save();

  emitBookingStatus(booking);

  await emitNotification({
    userId: booking.vendorId,
    title: 'Payment Received',
    message: `Customer completed ₹${booking.totalAmount} online payment for ${booking.bookingNumber}.`,
    type: 'payment',
    bookingId: booking._id,
  });

  await emitNotification({
    userId: booking.customerId,
    title: 'Payment Successful',
    message: `Invoice ${invoiceNumber} is ready for download.`,
    type: 'payment',
    bookingId: booking._id,
  });

  const populatedPay = await Booking.findById(booking._id)
    .populate('customerId', 'name email')
    .populate('vendorId', 'name email');

  void sendPaymentEmail({
    to: populatedPay?.customerId?.email,
    name: populatedPay?.customerId?.name,
    subject: `[SevaSetu] Payment Receipt — ${booking.bookingNumber}`,
    badge: 'Payment Confirmed',
    badgeColor: '#15803d',
    title: `₹${booking.totalAmount} Paid Successfully!`,
    message: `Your online payment for booking ${booking.bookingNumber} is verified. Invoice ${invoiceNumber} is ready for download.`,
    bookingId: booking._id,
    bookingNumber: booking.bookingNumber,
    amount: booking.totalAmount,
    invoiceNumber,
    paymentChannel,
  });

  void sendPaymentEmail({
    to: populatedPay?.vendorId?.email,
    name: populatedPay?.vendorId?.name,
    subject: `[SevaSetu] Payment Received — ${booking.bookingNumber}`,
    badge: 'Payment Received',
    badgeColor: '#0f766e',
    title: `Customer Paid ₹${booking.totalAmount}`,
    message: `Online payment has been verified for booking ${booking.bookingNumber}. Your estimated payout (90%) is ₹${booking.vendorPayoutAmount}.`,
    bookingId: booking._id,
    bookingNumber: booking.bookingNumber,
    amount: booking.totalAmount,
    invoiceNumber,
    paymentChannel,
  });

  return res.json({
    success: true,
    message: 'Payment verified successfully! Invoice is now available.',
    payment,
    booking,
  });
});

// POST /api/payment/failed (NFR Reliability: mark failure & auto-refund if paymentId was captured)
const reportPaymentFailure = asyncHandler(async (req, res) => {
  const { bookingId, razorpay_order_id, razorpay_payment_id, reason } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('Unauthorized.', 403);
  }

  const payment = await Payment.findOne({
    bookingId: booking._id,
    ...(razorpay_order_id ? { razorpayOrderId: razorpay_order_id } : {}),
  });

  if (payment) {
    payment.status = 'failed';
    payment.failureReason = reason || 'Payment cancelled or failed on gateway';

    // If Razorpay captured the payment despite client error, auto-refund immediately
    if (razorpay_payment_id && isRazorpayConfigured()) {
      try {
        const rp = getRazorpayClient();
        const rpPayment = await rp.payments.fetch(razorpay_payment_id);
        if (rpPayment?.status === 'captured') {
          const refund = await rp.payments.refund(razorpay_payment_id, {
            amount: rpPayment.amount,
            notes: { reason: 'Auto-refund on failed booking payment flow' },
          });
          payment.status = 'refunded';
          payment.refundId = refund.id;
          payment.refundStatus = 'processed';
          payment.refundAmount = rpPayment.amount / 100;
          payment.refundReason = 'Auto-refund triggered due to payment failure';
          payment.refundedAt = new Date();
          booking.paymentStatus = 'refunded';
        }
      } catch (err) {
        console.warn('Auto-refund check warning:', err.message);
      }
    }

    await payment.save();
  }

  if (booking.paymentStatus !== 'refunded' && booking.paymentStatus !== 'paid') {
    booking.paymentStatus = 'failed';
  }
  await booking.save();

  res.json({
    success: true,
    message:
      booking.paymentStatus === 'refunded'
        ? 'Payment failed after capture; automatic refund has been initiated.'
        : 'Payment failure recorded. You can retry payment or switch to COD.',
    booking,
    payment,
  });
});

// GET /api/payment/:bookingId/invoice (FR18 - PDF Invoice generation)
const downloadInvoice = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId)
    .populate('customerId', 'name email phone locality address')
    .populate('vendorId', 'name email phone locality vendorProfile.businessName')
    .populate('serviceId', 'title category duration price');

  if (!booking) throw new AppError('Booking not found.', 404);

  const isAllowed =
    booking.customerId._id.toString() === req.user._id.toString() ||
    booking.vendorId._id.toString() === req.user._id.toString() ||
    req.user.role === 'admin';

  if (!isAllowed) {
    throw new AppError('Not authorized to download this invoice.', 403);
  }

  const payment = await Payment.findOne({ bookingId: booking._id }).sort({ createdAt: -1 });

  generateInvoicePdf(
    {
      booking,
      payment,
      customer: booking.customerId,
      vendor: booking.vendorId,
      service: booking.serviceId,
    },
    res
  );
});

// GET /api/payment/my
const getMyPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.customerId = req.user._id;
  else if (req.user.role === 'vendor') filter.vendorId = req.user._id;

  const payments = await Payment.find(filter)
    .populate({
      path: 'bookingId',
      select: 'bookingNumber date slot status locality',
      populate: { path: 'serviceId', select: 'title category' },
    })
    .sort({ createdAt: -1 });

  res.json({ success: true, payments });
});

// POST /api/payment/webhook (Razorpay server-to-server signed webhook)
const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new AppError(
      'RAZORPAY_WEBHOOK_SECRET is not configured in server/.env.',
      503
    );
  }

  const signature = req.headers['x-razorpay-signature'];
  if (!signature || !req.rawBody) {
    throw new AppError('Missing Razorpay webhook signature or payload.', 400);
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature), 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError('Invalid Razorpay webhook signature.', 400);
  }

  const event = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;
  const refundEntity = req.body?.payload?.refund?.entity;

  if (event === 'payment.captured' && paymentEntity) {
    const orderId = paymentEntity.order_id;
    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (payment) {
      const booking = await Booking.findById(payment.bookingId);
      if (booking && booking.paymentStatus !== 'paid' && booking.paymentStatus !== 'refunded') {
        payment.razorpayPaymentId = paymentEntity.id;
        payment.paymentChannel = paymentEntity.method || 'razorpay';
        payment.invoiceNumber = payment.invoiceNumber || `INV-${booking.bookingNumber}`;
        payment.status = 'paid';
        payment.paidAt = payment.paidAt || new Date();
        payment.failureReason = '';
        await payment.save();

        // If booking was cancelled before webhook arrived, auto-refund
        if (booking.status === 'Cancelled' && isRazorpayConfigured()) {
          const razorpay = getRazorpayClient();
          const refund = await razorpay.payments.refund(paymentEntity.id, {
            amount: paymentEntity.amount || Math.round(booking.totalAmount * 100),
            notes: { reason: 'Auto-refund via webhook: booking already cancelled' },
          });
          payment.status = 'refunded';
          payment.refundId = refund.id;
          payment.refundStatus = 'processed';
          payment.refundAmount = (paymentEntity.amount || Math.round(booking.totalAmount * 100)) / 100;
          payment.refundReason = 'Auto-refund via webhook: booking was cancelled';
          payment.refundedAt = new Date();
          await payment.save();
          booking.paymentStatus = 'refunded';
        } else {
          booking.paymentStatus = 'paid';
          booking.paymentMethod = 'razorpay';
          booking.statusHistory.push({
            status: booking.status,
            updatedBy: 'system',
            note: `Payment confirmed via Razorpay webhook (${payment.paymentChannel.toUpperCase()})`,
            timestamp: new Date(),
          });
        }
        await booking.save();
        emitBookingStatus(booking);
        await emitNotification({
          userId: booking.customerId,
          title: booking.paymentStatus === 'refunded' ? 'Auto-Refund Processed' : 'Payment Confirmed',
          message:
            booking.paymentStatus === 'refunded'
              ? `Booking ${booking.bookingNumber} was cancelled; ₹${payment.refundAmount} refund initiated.`
              : `Payment received for booking ${booking.bookingNumber}. Invoice is ready.`,
          type: 'payment',
          bookingId: booking._id,
        });

        const populatedWh = await Booking.findById(booking._id).populate('customerId', 'name email');
        void sendPaymentEmail({
          to: populatedWh?.customerId?.email,
          name: populatedWh?.customerId?.name,
          subject:
            booking.paymentStatus === 'refunded'
              ? `[SevaSetu] Auto-Refund Processed — ${booking.bookingNumber}`
              : `[SevaSetu] Payment Confirmed — ${booking.bookingNumber}`,
          badge: booking.paymentStatus === 'refunded' ? 'Auto-Refund' : 'Payment Confirmed',
          badgeColor: booking.paymentStatus === 'refunded' ? '#0284c7' : '#15803d',
          title:
            booking.paymentStatus === 'refunded'
              ? `₹${payment.refundAmount} Refund Initiated`
              : `₹${booking.totalAmount} Payment Confirmed`,
          message:
            booking.paymentStatus === 'refunded'
              ? `Booking ${booking.bookingNumber} was cancelled before webhook confirmation; automatic refund has been initiated.`
              : `Payment received for booking ${booking.bookingNumber} via Razorpay. Your invoice ${payment.invoiceNumber || ''} is ready.`,
          bookingId: booking._id,
          bookingNumber: booking.bookingNumber,
          amount: booking.paymentStatus === 'refunded' ? payment.refundAmount : booking.totalAmount,
          invoiceNumber: payment.invoiceNumber || '',
          paymentChannel: payment.paymentChannel || 'razorpay',
          refundId: payment.refundId || '',
        });
      }
    }
  } else if (event === 'payment.failed' && paymentEntity) {
    const payment = await Payment.findOne({ razorpayOrderId: paymentEntity.order_id });
    if (payment && payment.status !== 'paid' && payment.status !== 'refunded') {
      payment.status = 'failed';
      payment.failureReason =
        paymentEntity.error_description || 'Payment failed (reported by Razorpay webhook)';
      await payment.save();
      const booking = await Booking.findById(payment.bookingId);
      if (booking && booking.paymentStatus !== 'paid' && booking.paymentStatus !== 'refunded') {
        booking.paymentStatus = 'failed';
        await booking.save();
        emitBookingStatus(booking);
      }
    }
  } else if ((event === 'refund.processed' || event === 'refund.failed') && refundEntity) {
    const payment = await Payment.findOne({
      $or: [
        { refundId: refundEntity.id },
        { razorpayPaymentId: refundEntity.payment_id },
      ],
    });
    if (payment) {
      if (event === 'refund.processed') {
        payment.refundId = refundEntity.id;
        payment.refundStatus = 'processed';
        payment.refundAmount = (refundEntity.amount || 0) / 100 || payment.amount;
        payment.refundedAt = payment.refundedAt || new Date();
        payment.status = 'refunded';
        await payment.save();
        const booking = await Booking.findById(payment.bookingId);
        if (booking) {
          booking.paymentStatus = 'refunded';
          await booking.save();
          emitBookingStatus(booking);
        }
      } else {
        payment.refundStatus = 'failed';
        payment.refundReason = refundEntity.notes?.reason || 'Refund failed on Razorpay';
        await payment.save();
      }
    }
  }

  return res.status(200).json({ success: true, received: true, event: event || 'unknown' });
});

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  reportPaymentFailure,
  downloadInvoice,
  getMyPayments,
  handleRazorpayWebhook,
};
