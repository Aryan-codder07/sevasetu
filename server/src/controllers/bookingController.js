// ============================================================
// Booking Controller (controllers/bookingController.js)
// Core booking engine + 4 WOW features:
//   - Slot Availability & Atomic Slot Locking (no double booking!)
//   - Create Booking (+ Coupon, Seva Coins max 20%, AMC Plan ₹0 credit)
//   - Status Updates (+ mandatory Before/After proof & +50/+20 coin rewards)
//   - Emergency 30-Min Booking (1.5x fare, alerts top 3 vendors)
//   - Smart Vendor Matching Score Algorithm
//   - Before / After Proof Photo Upload (ImageKit CDN)
// ============================================================

const crypto = require('crypto');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Coupon = require('../models/Coupon');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const {
  TIME_SLOTS,
  ACTIVE_SLOT_STATUSES,
  CANCELLABLE_CUSTOMER_STATUSES,
  VALID_VENDOR_TRANSITIONS,
  BOOKING_ACCEPT_TIMEOUT_MINUTES,
  ADMIN_COMMISSION_RATE,
} = require('../config/constants');
const { calculateBookingPricing, roundCurrency } = require('../utils/pricing');
const { awardCoins, debitCoins, calculateMaxCoinRedemption } = require('../utils/wallet');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { initiateAutoRefund, sweepExpiredPendingBookings } = require('../utils/bookingTimeout');
const { emitBookingStatus, emitNotification } = require('../socket');
const { sendBookingEmail } = require('../config/mailer');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const haversineKm = (a, b) => {
  if (!a?.lat || !a?.lng || !b?.lat || !b?.lng) return 2.5; // reasonable fallback distance
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 10) / 10;
};

const generateBookingNumber = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString().slice(-5);
  return `SS-${stamp}-${rand}`;
};

// GET /api/bookings/availability?vendorId=...&date=YYYY-MM-DD (FR9)
const getSlotAvailability = asyncHandler(async (req, res) => {
  await sweepExpiredPendingBookings();
  const { vendorId, date } = req.query;

  if (!vendorId || !date) {
    throw new AppError('vendorId and date are required.', 400);
  }

  const activeBookings = await Booking.find({
    vendorId,
    date,
    status: { $in: ACTIVE_SLOT_STATUSES },
    slotLockActive: true,
  }).select('slot status acceptDeadline');

  const bookedSlots = activeBookings.map((b) => b.slot);

  res.json({
    success: true,
    date,
    vendorId,
    slots: TIME_SLOTS.map((slot) => ({
      slot,
      available: !bookedSlots.includes(slot),
    })),
    bookedSlots,
  });
});

// POST /api/bookings (FR8, FR9, FR10, FR17, FR19, FR24)
const createBooking = asyncHandler(async (req, res) => {
  await sweepExpiredPendingBookings();

  const {
    serviceId,
    date,
    slot,
    address,
    locality,
    notes,
    paymentMethod = 'razorpay',
    couponCode,
    customerLocation,
    coinsToUse = 0,
    usePlanCredit = false,
  } = req.body;

  if (req.user.role !== 'customer') {
    throw new AppError('Only customer accounts can book services.', 403);
  }

  const service = await Service.findById(serviceId).populate('vendorId');
  if (!service || !service.isActive) {
    throw new AppError('This service is currently unavailable.', 404);
  }

  const vendor = service.vendorId;
  if (!vendor || !vendor.isActive || vendor.vendorProfile?.kycStatus !== 'approved') {
    throw new AppError('This vendor is currently unavailable for booking.', 400);
  }

  if (vendor._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot book your own service.', 400);
  }

  if (!TIME_SLOTS.includes(slot)) {
    throw new AppError('Invalid time slot selected.', 400);
  }

  // Validate date is today or future
  const todayStr = new Date().toISOString().split('T')[0];
  if (date < todayStr) {
    throw new AppError('Cannot book a service for a past date.', 400);
  }

  // Pre-check slot availability (DB unique partial index is the atomic backstop!)
  const slotLockKey = `${vendor._id.toString()}_${date}_${slot}`;
  const conflict = await Booking.findOne({ slotLockKey, slotLockActive: true });
  if (conflict) {
    throw new AppError(
      'This time slot is already locked by another booking. Please pick a different slot.',
      409
    );
  }

  // Server-side pricing + coupon + Seva Coins (max 20%) + AMC Plan credit + 10% commission
  const pricing = await calculateBookingPricing({
    baseAmount: service.price,
    couponCode,
  });

  let finalTotal = pricing.totalAmount;
  let coinsUsed = 0;
  let coinsDiscount = 0;
  let activeSub = null;
  let planCreditApplied = false;

  if (usePlanCredit) {
    activeSub = await Subscription.findOne({
      userId: req.user._id,
      status: 'active',
      remainingCredits: { $gt: 0 },
      expiryDate: { $gte: new Date() },
    }).sort({ expiryDate: 1 });

    if (activeSub) {
      activeSub.remainingCredits -= 1;
      await activeSub.save();
      planCreditApplied = true;
      finalTotal = 0;
    }
  }

  if (!planCreditApplied && Number(coinsToUse) > 0) {
    const freshCustomer = await User.findById(req.user._id).select('walletCoins');
    const maxAllowed = calculateMaxCoinRedemption(finalTotal, freshCustomer?.walletCoins || 0);
    const desired = Math.min(Math.floor(Number(coinsToUse)), maxAllowed);
    if (desired > 0) {
      const debited = await debitCoins({
        userId: req.user._id,
        amount: desired,
        reason: `Redeemed ${desired} Seva Coins on booking`,
        source: 'redemption',
      });
      if (debited) {
        coinsUsed = desired;
        coinsDiscount = desired;
        finalTotal = Math.max(0, roundCurrency(finalTotal - coinsDiscount));
      }
    }
  }

  const finalCommission = roundCurrency(finalTotal * ADMIN_COMMISSION_RATE);
  const finalVendorPayout = roundCurrency(finalTotal - finalCommission);

  const acceptDeadline = new Date(Date.now() + BOOKING_ACCEPT_TIMEOUT_MINUTES * 60 * 1000);
  const bookingNumber = generateBookingNumber();

  let booking;
  try {
    booking = await Booking.create({
      bookingNumber,
      customerId: req.user._id,
      vendorId: vendor._id,
      serviceId: service._id,
      date,
      slot,
      slotLockKey,
      slotLockActive: true,
      status: 'Pending',
      acceptDeadline,
      address,
      locality,
      customerLocation: {
        lat: customerLocation?.lat ?? null,
        lng: customerLocation?.lng ?? null,
      },
      notes: notes || '',
      baseAmount: pricing.baseAmount,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      coinsUsed,
      coinsDiscount,
      subscriptionId: activeSub?._id || null,
      planCreditApplied,
      totalAmount: finalTotal,
      commissionRate: pricing.commissionRate,
      commissionAmount: finalCommission,
      vendorPayoutAmount: finalVendorPayout,
      paymentMethod,
      paymentStatus: planCreditApplied ? 'paid' : paymentMethod === 'cod' ? 'cod_pending' : 'pending',
      statusHistory: [
        {
          status: 'Pending',
          updatedBy: 'customer',
          note: planCreditApplied
            ? `Booking created using AMC Plan Credit (${activeSub.planName}). Vendor has ${BOOKING_ACCEPT_TIMEOUT_MINUTES} mins to respond.`
            : `Booking created (${paymentMethod.toUpperCase()}${coinsUsed ? `, ${coinsUsed} Seva Coins applied` : ''}). Vendor has ${BOOKING_ACCEPT_TIMEOUT_MINUTES} mins to respond.`,
          timestamp: new Date(),
        },
      ],
    });
  } catch (err) {
    // Roll back coins/plan credit on slot collision
    if (planCreditApplied && activeSub) {
      await Subscription.findByIdAndUpdate(activeSub._id, { $inc: { remainingCredits: 1 } });
    }
    if (coinsUsed > 0) {
      await awardCoins({
        userId: req.user._id,
        amount: coinsUsed,
        reason: 'Refunded Seva Coins — booking slot conflict',
        source: 'refund',
      });
    }
    if (err.code === 11000) {
      throw new AppError(
        'Another customer just booked this time slot. Please choose a different slot.',
        409
      );
    }
    throw err;
  }

  // Increment coupon usage atomically
  if (pricing.coupon) {
    await Coupon.findByIdAndUpdate(pricing.coupon._id, { $inc: { usedCount: 1 } });
  }

  // Create initial Payment record for COD
  if (paymentMethod === 'cod') {
    await Payment.create({
      bookingId: booking._id,
      customerId: req.user._id,
      vendorId: vendor._id,
      invoiceNumber: `INV-${booking.bookingNumber}`,
      amount: pricing.totalAmount,
      commissionAmount: pricing.commissionAmount,
      vendorPayoutAmount: pricing.vendorPayoutAmount,
      method: 'cod',
      paymentChannel: 'cod',
      status: 'cod_pending',
    });
  }

  await Service.findByIdAndUpdate(service._id, { $inc: { bookingsCount: 1 } });

  const populated = await Booking.findById(booking._id)
    .populate('serviceId', 'title category price duration image')
    .populate('customerId', 'name phone email locality profileImage')
    .populate('vendorId', 'name phone email locality profileImage vendorProfile.businessName');

  emitBookingStatus(populated);

  await emitNotification({
    userId: vendor._id,
    title: 'New Booking Request! (5 min to accept)',
    message: `${req.user.name} booked "${service.title}" on ${date} (${slot}) in ${locality}.`,
    type: 'booking',
    bookingId: booking._id,
  });

  await emitNotification({
    userId: req.user._id,
    title: 'Booking Placed',
    message: `Your booking ${booking.bookingNumber} is waiting for vendor acceptance (5 min timer).`,
    type: 'booking',
    bookingId: booking._id,
  });

  // Send Gmail booking confirmations to both Customer and Vendor (non-blocking)
  const vendorDisplay = populated.vendorId?.vendorProfile?.businessName || populated.vendorId?.name || 'Vendor';
  void sendBookingEmail({
    to: populated.customerId?.email,
    name: populated.customerId?.name,
    subject: `[SevaSetu] Booking Placed — ${booking.bookingNumber}`,
    badge: 'Booking Placed',
    title: `Booking ${booking.bookingNumber} Received!`,
    message: `Your booking for "${service.title}" has been placed and is waiting for the vendor to accept (within ${BOOKING_ACCEPT_TIMEOUT_MINUTES} minutes).`,
    booking: populated,
    serviceTitle: service.title,
    counterpartyLabel: 'Service Partner',
    counterpartyName: vendorDisplay,
    note: notes || '',
  });

  void sendBookingEmail({
    to: populated.vendorId?.email,
    name: populated.vendorId?.name,
    subject: `[SevaSetu] New Booking Request — ${booking.bookingNumber}`,
    badge: 'New Request',
    title: `Action Needed: New Booking (${booking.bookingNumber})`,
    message: `${req.user.name} booked "${service.title}" in ${locality}. Please accept or decline within ${BOOKING_ACCEPT_TIMEOUT_MINUTES} minutes before the slot auto-releases.`,
    booking: populated,
    serviceTitle: service.title,
    counterpartyLabel: 'Customer',
    counterpartyName: req.user.name,
    note: notes || '',
  });

  res.status(201).json({
    success: true,
    message: 'Booking created successfully!',
    booking: populated,
  });
});

// GET /api/bookings/my
const getMyBookings = asyncHandler(async (req, res) => {
  await sweepExpiredPendingBookings();
  const { status } = req.query;

  const filter = {};
  if (req.user.role === 'customer') filter.customerId = req.user._id;
  else if (req.user.role === 'vendor') filter.vendorId = req.user._id;
  // admin gets all

  if (status && status !== 'All') filter.status = status;

  const bookings = await Booking.find(filter)
    .populate('serviceId', 'title category price duration image')
    .populate('customerId', 'name phone email locality profileImage')
    .populate('vendorId', 'name phone email locality profileImage vendorProfile.businessName vendorProfile.avgRating')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    bookings,
  });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  await sweepExpiredPendingBookings();

  const booking = await Booking.findById(req.params.id)
    .populate('serviceId', 'title category price duration image description')
    .populate('customerId', 'name phone email locality address profileImage')
    .populate(
      'vendorId',
      'name phone email locality profileImage vendorProfile.businessName vendorProfile.avgRating vendorProfile.liveLocation'
    );

  if (!booking) throw new AppError('Booking not found.', 404);

  const isParticipant =
    booking.customerId._id.toString() === req.user._id.toString() ||
    booking.vendorId._id.toString() === req.user._id.toString() ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new AppError('You are not authorized to view this booking.', 403);
  }

  const payment = await Payment.findOne({ bookingId: booking._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    booking,
    payment,
  });
});

// PUT /api/bookings/:id/status (FR10, FR11, FR12, FR15)
const updateBookingStatus = asyncHandler(async (req, res) => {
  await sweepExpiredPendingBookings();
  const { status: nextStatus, reason } = req.body;

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isCustomer = booking.customerId.toString() === req.user._id.toString();
  const isVendor = booking.vendorId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isVendor && !isAdmin) {
    throw new AppError('You are not authorized to update this booking.', 403);
  }

  // Customer can only Cancel before service starts (FR12)
  if (isCustomer && !isAdmin) {
    if (nextStatus !== 'Cancelled') {
      throw new AppError('Customers can only cancel bookings.', 403);
    }
    if (!CANCELLABLE_CUSTOMER_STATUSES.includes(booking.status)) {
      throw new AppError(
        `Cannot cancel booking once service is ${booking.status}.`,
        400
      );
    }
  }

  // Vendor transition rules (FR10, FR11)
  if (isVendor && !isAdmin) {
    if (booking.status === 'Pending' && booking.acceptDeadline < new Date()) {
      throw new AppError('The 5-minute acceptance window for this booking has expired.', 400);
    }
    const allowed = VALID_VENDOR_TRANSITIONS[booking.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        `Invalid status transition from "${booking.status}" to "${nextStatus}".`,
        400
      );
    }
  }

  // Prevent updating terminal states
  if (['Completed', 'Cancelled'].includes(booking.status) && !isAdmin) {
    throw new AppError(`Booking is already ${booking.status}.`, 400);
  }

  // WOW Feature 4: Mandatory Before & After photo proof before marking Completed
  if (nextStatus === 'Completed' && isVendor && !isAdmin) {
    if (!booking.beforeImage || !booking.afterImage) {
      throw new AppError(
        'Before & After proof photos are mandatory before marking a booking as Completed. Please upload both photos first.',
        400
      );
    }
  }

  booking.status = nextStatus;

  // Release slot lock on Completed or Cancelled
  if (['Completed', 'Cancelled'].includes(nextStatus)) {
    booking.slotLockActive = false;
  }

  if (nextStatus === 'Cancelled') {
    booking.cancellationReason = reason || `Cancelled by ${req.user.role}`;
    booking.cancelledBy = req.user.role;
    if (booking.paymentStatus === 'paid' && !booking.planCreditApplied) {
      await initiateAutoRefund(booking, booking.cancellationReason);
    }
    if (booking.planCreditApplied && booking.subscriptionId) {
      await Subscription.findByIdAndUpdate(booking.subscriptionId, {
        $inc: { remainingCredits: 1 },
      });
    }
    if (booking.coinsUsed > 0) {
      await awardCoins({
        userId: booking.customerId,
        amount: booking.coinsUsed,
        reason: `Refunded coins from cancelled booking ${booking.bookingNumber}`,
        source: 'refund',
        bookingId: booking._id,
      });
    }
  }

  if (nextStatus === 'Completed') {
    await User.findByIdAndUpdate(booking.vendorId, {
      $inc: { 'vendorProfile.completedJobs': 1 },
    });
    if (booking.paymentMethod === 'cod' && booking.paymentStatus === 'cod_pending') {
      booking.paymentStatus = 'cod_collected';
      await Payment.findOneAndUpdate(
        { bookingId: booking._id, method: 'cod' },
        { status: 'cod_collected', paidAt: new Date() }
      );
    }

    // WOW Feature 6: Award +50 Seva Coins to Customer & +20 Seva Coins to Vendor
    await awardCoins({
      userId: booking.customerId,
      amount: 50,
      reason: `Booking ${booking.bookingNumber} completed reward`,
      source: 'booking_reward',
      bookingId: booking._id,
    });
    await awardCoins({
      userId: booking.vendorId,
      amount: 20,
      reason: `Job ${booking.bookingNumber} completed bonus`,
      source: 'booking_reward',
      bookingId: booking._id,
    });
  }

  booking.statusHistory.push({
    status: nextStatus,
    updatedBy: req.user.role,
    note: reason || `Status changed to ${nextStatus}`,
    timestamp: new Date(),
  });

  await booking.save();

  const populated = await Booking.findById(booking._id)
    .populate('serviceId', 'title category price duration image')
    .populate('customerId', 'name phone email locality profileImage')
    .populate('vendorId', 'name phone email locality profileImage vendorProfile.businessName');

  emitBookingStatus(populated);

  // Notify the other party (FR15)
  const targetUserId = isVendor ? booking.customerId : booking.vendorId;
  await emitNotification({
    userId: targetUserId,
    title: `Booking ${nextStatus}`,
    message: `Booking ${booking.bookingNumber} status updated to ${nextStatus}.`,
    type: 'booking',
    bookingId: booking._id,
  });

  // Send Gmail step notification to both Customer and Vendor (non-blocking)
  const serviceTitle = populated.serviceId?.title || 'Home Service';
  const vendorDisplay = populated.vendorId?.vendorProfile?.businessName || populated.vendorId?.name || 'Vendor';
  const stepMessages = {
    Accepted: {
      customer: `${vendorDisplay} accepted your booking! Your time slot is confirmed.`,
      vendor: `You accepted booking ${booking.bookingNumber}. Please arrive on schedule.`,
    },
    'On-The-Way': {
      customer: `${vendorDisplay} is on the way to ${booking.locality}. Open tracking to view live location!`,
      vendor: `You marked booking ${booking.bookingNumber} as On-The-Way.`,
    },
    'In-Progress': {
      customer: `Your service "${serviceTitle}" has started.`,
      vendor: `You marked booking ${booking.bookingNumber} as In-Progress.`,
    },
    Completed: {
      customer: `Your service "${serviceTitle}" is completed! You can download your invoice and leave a review.`,
      vendor: `Booking ${booking.bookingNumber} is marked Completed. Great job!`,
    },
    Cancelled: {
      customer: `Booking ${booking.bookingNumber} has been cancelled.${booking.paymentStatus === 'refunded' ? ' An automatic refund has been initiated.' : ''}`,
      vendor: `Booking ${booking.bookingNumber} has been cancelled. The time slot is now released.`,
    },
  };
  const stepCopy = stepMessages[nextStatus] || {
    customer: `Your booking ${booking.bookingNumber} status is now ${nextStatus}.`,
    vendor: `Booking ${booking.bookingNumber} status is now ${nextStatus}.`,
  };

  void sendBookingEmail({
    to: populated.customerId?.email,
    name: populated.customerId?.name,
    subject: `[SevaSetu] Booking ${booking.bookingNumber} — ${nextStatus}`,
    badge: `Step: ${nextStatus}`,
    title: `Booking ${booking.bookingNumber} is now ${nextStatus}`,
    message: stepCopy.customer,
    booking: populated,
    serviceTitle,
    counterpartyLabel: 'Service Partner',
    counterpartyName: vendorDisplay,
    note: reason || '',
  });

  void sendBookingEmail({
    to: populated.vendorId?.email,
    name: populated.vendorId?.name,
    subject: `[SevaSetu] Booking ${booking.bookingNumber} — ${nextStatus}`,
    badge: `Step: ${nextStatus}`,
    title: `Booking ${booking.bookingNumber} updated to ${nextStatus}`,
    message: stepCopy.vendor,
    booking: populated,
    serviceTitle,
    counterpartyLabel: 'Customer',
    counterpartyName: populated.customerId?.name || 'Customer',
    note: reason || '',
  });

  res.json({
    success: true,
    message: `Booking status updated to ${nextStatus}.`,
    booking: populated,
  });
});

// GET /api/bookings/vendor/earnings (Vendor earnings summary with 90% payout)
const getVendorEarnings = asyncHandler(async (req, res) => {
  const vendorId = req.user._id;

  const bookings = await Booking.find({
    vendorId,
    status: 'Completed',
  }).select('totalAmount commissionAmount vendorPayoutAmount paymentMethod paymentStatus date createdAt bookingNumber');

  const totals = bookings.reduce(
    (acc, b) => {
      acc.grossRevenue += b.totalAmount;
      acc.platformCommission += b.commissionAmount;
      acc.netEarnings += b.vendorPayoutAmount;
      acc.completedJobs += 1;
      if (b.paymentMethod === 'razorpay') acc.onlineEarnings += b.vendorPayoutAmount;
      if (b.paymentMethod === 'cod') acc.codEarnings += b.vendorPayoutAmount;
      return acc;
    },
    {
      grossRevenue: 0,
      platformCommission: 0,
      netEarnings: 0,
      onlineEarnings: 0,
      codEarnings: 0,
      completedJobs: 0,
    }
  );

  res.json({
    success: true,
    earnings: totals,
    recentCompleted: bookings.slice(0, 15),
  });
});

// POST /api/bookings/match-vendor (WOW Feature 5 — Smart Vendor Matching Algorithm)
const matchBestVendor = asyncHandler(async (req, res) => {
  const { category, locality, customerLocation } = req.body;
  if (!category) {
    throw new AppError('Service category is required for smart vendor matching.', 400);
  }

  const services = await Service.find({
    isActive: true,
    category: new RegExp(`^${String(category).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  }).populate('vendorId', 'name locality vendorProfile isActive');

  const seen = new Set();
  const candidates = [];

  for (const s of services) {
    const v = s.vendorId;
    if (!v || !v.isActive || v.vendorProfile?.kycStatus !== 'approved') continue;
    if (seen.has(v._id.toString())) continue;
    seen.add(v._id.toString());

    const rating = Number(v.vendorProfile?.avgRating || 4.5);
    const totalJobs = Number(v.vendorProfile?.completedJobs || 0);
    const isAvailable = v.vendorProfile?.isAvailable !== false;
    const distanceKm = haversineKm(customerLocation, v.vendorProfile?.liveLocation);

    // Exact formula from specification:
    // Score = (Rating * 20) + (TotalJobs / 100) - (DistanceKm * 2) + (IsAvailable ? 10 : 0)
    const score = Math.round(
      ((rating * 20) + (totalJobs / 100) - (distanceKm * 2) + (isAvailable ? 10 : 0)) * 10
    ) / 10;

    const cityMatch =
      !locality ||
      locality === 'All' ||
      s.localities?.some((l) => l.toLowerCase().includes(locality.toLowerCase()) || l.toLowerCase() === 'all india');

    candidates.push({
      vendorId: v._id,
      serviceId: s._id,
      serviceTitle: s.title,
      price: s.price,
      name: v.name,
      businessName: v.vendorProfile?.businessName || v.name,
      locality: v.locality,
      rating,
      totalJobs,
      isAvailable,
      distanceKm,
      cityMatch,
      score,
      explanation: `Matched ${v.vendorProfile?.businessName || v.name} (Score: ${score}) — ${distanceKm} km away • ${rating.toFixed(1)}★ • ${totalJobs} jobs`,
    });
  }

  if (candidates.length === 0) {
    throw new AppError(`No verified vendors found for "${category}" yet.`, 404);
  }

  candidates.sort((a, b) => {
    if (a.cityMatch !== b.cityMatch) return a.cityMatch ? -1 : 1;
    return b.score - a.score;
  });

  res.json({
    success: true,
    formula: 'Score = (Rating × 20) + (TotalJobs / 100) - (DistanceKm × 2) + (IsAvailable ? 10 : 0)',
    bestMatch: candidates[0],
    candidates: candidates.slice(0, 5),
  });
});

// POST /api/bookings/emergency (WOW Feature 2 — Urgent 30-Min Booking, 1.5x Price)
const createEmergencyBooking = asyncHandler(async (req, res) => {
  const { serviceId, address, locality, notes, customerLocation, paymentMethod = 'cod' } = req.body;
  const service = await Service.findById(serviceId).populate('vendorId');
  if (!service || !service.isActive) {
    throw new AppError('Service not found or inactive.', 404);
  }

  // Find top 3 available emergency vendors matching category
  const matchingServices = await Service.find({
    isActive: true,
    category: service.category,
  }).populate('vendorId');

  const vendorPool = [];
  const seen = new Set();
  for (const s of matchingServices) {
    const v = s.vendorId;
    if (!v || !v.isActive || v.vendorProfile?.kycStatus !== 'approved') continue;
    if (seen.has(v._id.toString())) continue;
    seen.add(v._id.toString());
    if (v.vendorProfile?.isAvailable === false) continue;
    if (v.vendorProfile?.isEmergencyAvailable === false) continue;
    vendorPool.push(v);
  }

  vendorPool.sort((a, b) => (b.vendorProfile?.avgRating || 0) - (a.vendorProfile?.avgRating || 0));
  const topVendors = vendorPool.length > 0 ? vendorPool.slice(0, 3) : [service.vendorId];
  const assignedVendor = topVendors[0];

  const emergencyBase = roundCurrency(service.price * 1.5);
  const commissionAmount = roundCurrency(emergencyBase * ADMIN_COMMISSION_RATE);
  const vendorPayoutAmount = roundCurrency(emergencyBase - commissionAmount);

  const todayStr = new Date().toISOString().split('T')[0];
  const emergencySlot = TIME_SLOTS[0];
  const slotLockKey = `EMG_${assignedVendor._id}_${Date.now()}`;
  const acceptDeadline = new Date(Date.now() + 2.5 * 60 * 1000); // 2 min 30 sec countdown

  const booking = await Booking.create({
    bookingNumber: `EMG-${generateBookingNumber().replace('SS-', '')}`,
    customerId: req.user._id,
    vendorId: assignedVendor._id,
    serviceId: service._id,
    date: todayStr,
    slot: emergencySlot,
    slotLockKey,
    slotLockActive: true,
    status: 'Pending',
    isEmergency: true,
    emergencyCandidates: topVendors.map((v) => v._id),
    acceptDeadline,
    address: address || req.user.address || 'Urgent Doorstep Address',
    locality: locality || req.user.locality || 'India',
    customerLocation: {
      lat: customerLocation?.lat ?? null,
      lng: customerLocation?.lng ?? null,
    },
    notes: notes ? `[URGENT 30 MIN] ${notes}` : '[URGENT 30 MIN] Emergency service requested.',
    baseAmount: emergencyBase,
    discountAmount: 0,
    totalAmount: emergencyBase,
    commissionRate: ADMIN_COMMISSION_RATE,
    commissionAmount,
    vendorPayoutAmount,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'cod_pending' : 'pending',
    statusHistory: [
      {
        status: 'Pending',
        updatedBy: 'customer',
        note: `Emergency 30-min booking created (1.5× price: ₹${emergencyBase}). Notified top ${topVendors.length} vendor(s).`,
        timestamp: new Date(),
      },
    ],
  });

  // Notify top 3 emergency vendors via Socket.io instantly
  for (const v of topVendors) {
    await emitNotification({
      userId: v._id,
      title: '🚨 URGENT 30-Min Emergency Booking!',
      message: `${req.user.name} needs "${service.title}" urgently in ${booking.locality} (₹${emergencyBase} — 1.5× fare).`,
      type: 'booking',
      bookingId: booking._id,
    });
  }

  const populated = await Booking.findById(booking._id)
    .populate('serviceId', 'title category price duration image')
    .populate('customerId', 'name phone email locality')
    .populate('vendorId', 'name phone email locality vendorProfile.businessName');

  emitBookingStatus(populated);

  res.status(201).json({
    success: true,
    message: `Urgent booking created! Top ${topVendors.length} nearby vendor(s) alerted instantly.`,
    notifiedVendorsCount: topVendors.length,
    booking: populated,
  });
});

// POST /api/bookings/:id/upload-proof (WOW Feature 4 — Before & After Proof Photos)
const uploadBookingProof = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError('Booking not found.', 404);

  const isVendor = booking.vendorId.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isVendor && !isAdmin) {
    throw new AppError('Only the assigned vendor can upload proof photos.', 403);
  }

  const beforeFile = req.files?.beforeImage?.[0];
  const afterFile = req.files?.afterImage?.[0];
  if (!beforeFile && !afterFile) {
    throw new AppError('Please upload at least one image (beforeImage or afterImage).', 400);
  }

  if (beforeFile) {
    if (booking.beforeImagePublicId) {
      await deleteFromCloudinary(booking.beforeImagePublicId);
    }
    const up = await uploadBufferToCloudinary(
      beforeFile.buffer,
      'sevasetu/proofs',
      'image',
      beforeFile.mimetype
    );
    booking.beforeImage = up.url;
    booking.beforeImagePublicId = up.publicId;
  }

  if (afterFile) {
    if (booking.afterImagePublicId) {
      await deleteFromCloudinary(booking.afterImagePublicId);
    }
    const up = await uploadBufferToCloudinary(
      afterFile.buffer,
      'sevasetu/proofs',
      'image',
      afterFile.mimetype
    );
    booking.afterImage = up.url;
    booking.afterImagePublicId = up.publicId;
  }

  booking.statusHistory.push({
    status: booking.status,
    updatedBy: req.user.role,
    note: `Uploaded proof photo(s): ${[beforeFile ? 'Before' : null, afterFile ? 'After' : null]
      .filter(Boolean)
      .join(' & ')}`,
    timestamp: new Date(),
  });

  await booking.save();

  const populated = await Booking.findById(booking._id)
    .populate('serviceId', 'title category price duration image')
    .populate('customerId', 'name phone email locality')
    .populate('vendorId', 'name phone email locality vendorProfile.businessName');

  emitBookingStatus(populated);

  await emitNotification({
    userId: booking.customerId,
    title: 'Work Proof Photos Uploaded',
    message: `Vendor uploaded ${[beforeFile ? 'BEFORE' : null, afterFile ? 'AFTER' : null]
      .filter(Boolean)
      .join(' & ')} photo(s) for booking ${booking.bookingNumber}.`,
    type: 'booking',
    bookingId: booking._id,
  });

  res.json({
    success: true,
    message: 'Proof photo(s) uploaded successfully!',
    booking: populated,
  });
});

module.exports = {
  getSlotAvailability,
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  getVendorEarnings,
  matchBestVendor,
  createEmergencyBooking,
  uploadBookingProof,
};
