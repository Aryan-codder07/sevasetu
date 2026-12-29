// ============================================================
// Chat History Controller (controllers/chatController.js)
// Booking ke purane chat messages MongoDB se load karta hai
// aur incoming messages ko read mark karta hai.
// ============================================================

const Message = require('../models/Message');
const Booking = require('../models/Booking');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/chat/:bookingId
const getBookingMessages = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId).select('customerId vendorId');
  if (!booking) throw new AppError('Booking not found.', 404);

  const isParticipant =
    booking.customerId.toString() === req.user._id.toString() ||
    booking.vendorId.toString() === req.user._id.toString() ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You are not authorized to view messages for this booking.', 403);
  }

  const messages = await Message.find({ bookingId: booking._id }).sort({ createdAt: 1 });

  // Mark incoming messages as read
  await Message.updateMany(
    { bookingId: booking._id, senderId: { $ne: req.user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  res.json({ success: true, messages });
});

module.exports = {
  getBookingMessages,
};
