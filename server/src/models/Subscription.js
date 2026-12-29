// ============================================================
// User Subscription Model (models/Subscription.js)
// Customer ne kaunsa AMC plan liya hai, kitne credits bache hain,
// aur plan kab expire hoga — ye sab yahan track hota hai.
// ============================================================

const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    planName: {
      type: String,
      required: true,
    },
    totalCredits: {
      type: Number,
      required: true,
      min: 1,
    },
    remainingCredits: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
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

subscriptionSchema.index({ userId: 1, status: 1, expiryDate: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
