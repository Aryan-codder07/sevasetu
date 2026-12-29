// ============================================================
// Free 5-Min Video Consultation Controller (controllers/videoController.js)
// Customer & Vendor ke liye unique Jitsi Meet room URL generate karta hai
// aur dusre participant ko instant Socket.io notification bhejta hai.
// ============================================================

const crypto = require('crypto');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { emitNotification } = require('../socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// POST /api/video/create-room (WOW Feature 7 — Free 5-Min Jitsi Meet Video Consultation)
const createVideoRoom = asyncHandler(async (req, res) => {
  const { vendorId, bookingId } = req.body;

  let vendor = null;
  if (vendorId) {
    vendor = await User.findById(vendorId).select('name vendorProfile.businessName');
    if (!vendor) throw new AppError('Vendor not found.', 404);
  }

  const roomToken = `SevaSetu-${crypto.randomBytes(5).toString('hex')}`;
  const roomUrl = `https://meet.jit.si/${roomToken}`;

  if (vendor) {
    await emitNotification({
      userId: vendor._id,
      title: 'Incoming Free Video Consultation (5 Min)',
      message: `${req.user.name} started a 5-min free consultation call. Join now!`,
      type: 'chat',
      bookingId: bookingId || null,
    });
  }

  if (bookingId) {
    const booking = await Booking.findById(bookingId).select('customerId vendorId');
    if (booking) {
      const targetId =
        booking.customerId.toString() === req.user._id.toString()
          ? booking.vendorId
          : booking.customerId;
      await emitNotification({
        userId: targetId,
        title: 'Video Call Link Ready',
        message: `${req.user.name} created a 5-min consultation room: ${roomUrl}`,
        type: 'chat',
        bookingId,
      });
    }
  }

  res.status(201).json({
    success: true,
    roomId: roomToken,
    roomUrl,
    durationSeconds: 300,
    message: 'Free 5-minute video consultation room is ready!',
  });
});

module.exports = { createVideoRoom };
