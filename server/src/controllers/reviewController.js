// ============================================================
// Review & Rating Controller (controllers/reviewController.js)
// Sirf Completed booking par customer review de sakta hai;
// Service & Vendor ki average rating automatically recalculate hoti hai.
// ============================================================

const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User');
const { emitNotification } = require('../socket');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const recalculateRatings = async (serviceId, vendorId) => {
  const serviceAgg = await Review.aggregate([
    { $match: { serviceId: new mongoose.Types.ObjectId(serviceId) } },
    { $group: { _id: '$serviceId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (serviceAgg.length) {
    await Service.findByIdAndUpdate(serviceId, {
      avgRating: Math.round(serviceAgg[0].avgRating * 10) / 10,
      numReviews: serviceAgg[0].count,
    });
  }

  const vendorAgg = await Review.aggregate([
    { $match: { vendorId: new mongoose.Types.ObjectId(vendorId) } },
    { $group: { _id: '$vendorId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (vendorAgg.length) {
    await User.findByIdAndUpdate(vendorId, {
      'vendorProfile.avgRating': Math.round(vendorAgg[0].avgRating * 10) / 10,
      'vendorProfile.numReviews': vendorAgg[0].count,
    });
  }
};

// POST /api/reviews (FR20, FR21)
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError('Booking not found.', 404);

  if (booking.customerId.toString() !== req.user._id.toString()) {
    throw new AppError('You can only review your own bookings.', 403);
  }
  if (booking.status !== 'Completed') {
    throw new AppError('You can only submit a review after the service is completed.', 400);
  }
  if (booking.reviewed) {
    throw new AppError('You have already reviewed this booking.', 409);
  }

  const review = await Review.create({
    bookingId: booking._id,
    serviceId: booking.serviceId,
    vendorId: booking.vendorId,
    customerId: req.user._id,
    rating: Number(rating),
    comment: comment || '',
  });

  booking.reviewed = true;
  await booking.save();

  await recalculateRatings(booking.serviceId, booking.vendorId);

  await emitNotification({
    userId: booking.vendorId,
    title: `New ${rating}-Star Review`,
    message: `${req.user.name} rated your service on booking ${booking.bookingNumber}.`,
    type: 'review',
    bookingId: booking._id,
  });

  const populated = await Review.findById(review._id).populate(
    'customerId',
    'name profileImage locality'
  );

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review: populated,
  });
});

// GET /api/reviews/service/:serviceId
const getServiceReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ serviceId: req.params.serviceId })
    .populate('customerId', 'name profileImage locality')
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

// GET /api/reviews/vendor/:vendorId
const getVendorReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ vendorId: req.params.vendorId })
    .populate('customerId', 'name profileImage locality')
    .populate('serviceId', 'title category')
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

module.exports = {
  createReview,
  getServiceReviews,
  getVendorReviews,
};
