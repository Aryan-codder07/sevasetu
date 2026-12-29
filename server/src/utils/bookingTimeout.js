// ============================================================
// Booking 5-Min Auto-Cancel & Auto-Refund Helper (utils/bookingTimeout.js)
// Har 30 second me check karta hai ki koi Pending booking 5 min se zyada
// ignore to nahi hui. Agar hui, to auto-cancel karke slot free kar deta hai
// aur prepaid Razorpay bookings par automatic refund initiate karta hai.
// ============================================================

const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { getRazorpayClient, isRazorpayConfigured } = require('../config/razorpay');
const { sendBookingEmail, sendPaymentEmail } = require('../config/mailer');
const { emitBookingStatus, emitNotification } = require('../socket');

const initiateAutoRefund = async (booking, reason) => {
  const payment = await Payment.findOne({
    bookingId: booking._id,
    method: 'razorpay',
    status: 'paid',
  });

  if (!payment || !payment.razorpayPaymentId || payment.refundStatus === 'processed') {
    return null;
  }

  if (!isRazorpayConfigured()) {
    payment.refundStatus = 'pending';
    payment.refundReason = `${reason} (Razorpay keys missing; pending manual refund)`;
    await payment.save();
    return payment;
  }

  try {
    const razorpay = getRazorpayClient();
    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
      amount: Math.round(payment.amount * 100),
      notes: {
        bookingNumber: booking.bookingNumber,
        reason,
      },
    });

    payment.refundId = refund.id;
    payment.refundStatus = 'processed';
    payment.refundAmount = payment.amount;
    payment.refundReason = reason;
    payment.refundedAt = new Date();
    payment.status = 'refunded';
    await payment.save();

    booking.paymentStatus = 'refunded';
    await booking.save();

    await emitNotification({
      userId: booking.customerId,
      title: 'Refund Initiated',
      message: `₹${payment.amount} refund initiated for booking ${booking.bookingNumber}. Refund ID: ${refund.id}`,
      type: 'payment',
      bookingId: booking._id,
    });

    const populatedRefund = await Booking.findById(booking._id).populate('customerId', 'name email');
    if (populatedRefund?.customerId?.email) {
      void sendPaymentEmail({
        to: populatedRefund.customerId.email,
        name: populatedRefund.customerId.name,
        subject: `[SevaSetu] Refund Initiated — ${booking.bookingNumber}`,
        badge: 'Refund Processed',
        badgeColor: '#0284c7',
        title: `₹${payment.amount} Refund Initiated`,
        message: `Your refund for booking ${booking.bookingNumber} has been initiated. Reason: ${reason}`,
        bookingId: booking._id,
        bookingNumber: booking.bookingNumber,
        amount: payment.amount,
        invoiceNumber: payment.invoiceNumber || '',
        refundId: refund.id,
      });
    }

    return payment;
  } catch (err) {
    console.error('Auto-refund error:', err.message);
    payment.refundStatus = 'failed';
    payment.refundReason = `${reason} | Error: ${err.message}`;
    await payment.save();
    return payment;
  }
};

const sweepExpiredPendingBookings = async () => {
  try {
    const expired = await Booking.find({
      status: 'Pending',
      acceptDeadline: { $lt: new Date() },
    });

    for (const booking of expired) {
      booking.status = 'Cancelled';
      booking.slotLockActive = false;
      booking.cancellationReason =
        'Vendor did not respond within the 5-minute acceptance window.';
      booking.cancelledBy = 'system';
      booking.statusHistory.push({
        status: 'Cancelled',
        updatedBy: 'system',
        note: 'Auto-cancelled after 5-minute acceptance timeout.',
        timestamp: new Date(),
      });
      await booking.save();

      if (booking.paymentStatus === 'paid') {
        await initiateAutoRefund(booking, 'Vendor acceptance timeout (5 minutes)');
      }

      emitBookingStatus(booking);

      await emitNotification({
        userId: booking.customerId,
        title: 'Booking Auto-Cancelled',
        message: `Booking ${booking.bookingNumber} expired as vendor didn't accept within 5 mins. The slot is released.`,
        type: 'booking',
        bookingId: booking._id,
      });

      await emitNotification({
        userId: booking.vendorId,
        title: 'Booking Request Missed',
        message: `You missed the 5-minute window for booking ${booking.bookingNumber}.`,
        type: 'booking',
        bookingId: booking._id,
      });

      const populatedExpired = await Booking.findById(booking._id)
        .populate('serviceId', 'title')
        .populate('customerId', 'name email')
        .populate('vendorId', 'name email vendorProfile.businessName');

      if (populatedExpired) {
        void sendBookingEmail({
          to: populatedExpired.customerId?.email,
          name: populatedExpired.customerId?.name,
          subject: `[SevaSetu] Booking Auto-Cancelled — ${booking.bookingNumber}`,
          badge: 'Auto-Cancelled',
          title: `Booking ${booking.bookingNumber} Expired`,
          message: `The vendor did not accept your booking within 5 minutes, so it was automatically cancelled and the slot released.${booking.paymentStatus === 'refunded' ? ' Your refund has been initiated.' : ''}`,
          booking: populatedExpired,
          serviceTitle: populatedExpired.serviceId?.title,
          counterpartyLabel: 'Service Partner',
          counterpartyName: populatedExpired.vendorId?.vendorProfile?.businessName || populatedExpired.vendorId?.name,
        });

        void sendBookingEmail({
          to: populatedExpired.vendorId?.email,
          name: populatedExpired.vendorId?.name,
          subject: `[SevaSetu] Missed Booking Request — ${booking.bookingNumber}`,
          badge: 'Request Missed',
          title: `You Missed Booking ${booking.bookingNumber}`,
          message: 'The 5-minute acceptance timer expired, so this booking was auto-cancelled and the slot released.',
          booking: populatedExpired,
          serviceTitle: populatedExpired.serviceId?.title,
          counterpartyLabel: 'Customer',
          counterpartyName: populatedExpired.customerId?.name,
        });
      }
    }
  } catch (err) {
    console.error('Booking timeout sweeper error:', err.message);
  }
};

const startBookingTimeoutSweeper = () => {
  // Check every 30 seconds
  const interval = setInterval(sweepExpiredPendingBookings, 30 * 1000);
  if (interval.unref) interval.unref();
  return interval;
};

module.exports = {
  initiateAutoRefund,
  sweepExpiredPendingBookings,
  startBookingTimeoutSweeper,
};
