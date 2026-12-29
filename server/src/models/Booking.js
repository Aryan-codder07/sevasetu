// ============================================================
// Booking Model / Schema (models/Booking.js)
// Har booking ka complete record: schedule, atomic slot lock (slotLockKey),
// status lifecycle, pricing/commission, Seva Coins, AMC Plan credit,
// emergency 30-min flag, smart vendor score, aur Before/After proof photos.
// ============================================================

const mongoose = require('mongoose');
const {
  BOOKING_STATUSES,
  TIME_SLOTS,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
} = require('../config/constants');

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: [true, 'Booking date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    slot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: TIME_SLOTS,
    },
    // Atomic slot-locking mechanism: unique only while slotLockActive === true
    slotLockKey: {
      type: String,
      required: true,
    },
    slotLockActive: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Pending',
      index: true,
    },
    acceptDeadline: {
      type: Date,
      required: true,
    },
    address: {
      type: String,
      required: [true, 'Service address is required'],
      trim: true,
    },
    locality: {
      type: String,
      required: [true, 'City / locality is required'],
      trim: true,
    },
    customerLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    vendorLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    // Pricing breakdown (server-calculated)
    baseAmount: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: null },
    coinsUsed: { type: Number, default: 0, min: 0 },
    coinsDiscount: { type: Number, default: 0, min: 0 },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      default: null,
    },
    planCreditApplied: { type: Boolean, default: false },
    totalAmount: { type: Number, required: true, min: 0 },
    commissionRate: { type: Number, required: true, default: 0.1 },
    commissionAmount: { type: Number, required: true, min: 0 },
    vendorPayoutAmount: { type: Number, required: true, min: 0 },

    // Emergency 30-Min Booking & Smart Vendor Matching (WOW Features 2 & 5)
    isEmergency: { type: Boolean, default: false },
    emergencyCandidates: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    matchedVendorScore: { type: Number, default: null },
    matchedVendorReason: { type: String, default: '' },

    // Before / After Photo Proof (WOW Feature 4)
    beforeImage: { type: String, default: '' },
    beforeImagePublicId: { type: String, default: '' },
    afterImage: { type: String, default: '' },
    afterImagePublicId: { type: String, default: '' },

    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: String,
      enum: ['', 'customer', 'vendor', 'admin', 'system'],
      default: '',
    },
    reviewed: {
      type: Boolean,
      default: false,
    },
    statusHistory: [
      {
        status: { type: String, enum: BOOKING_STATUSES },
        updatedBy: { type: String, default: 'system' },
        note: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent double-booking the same vendor, date & slot while active
bookingSchema.index(
  { slotLockKey: 1 },
  {
    unique: true,
    partialFilterExpression: { slotLockActive: true },
  }
);

bookingSchema.index({ status: 1, acceptDeadline: 1 });
bookingSchema.index({ vendorId: 1, date: 1, slot: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
