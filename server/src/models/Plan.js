// ============================================================
// AMC Subscription Plan Model (models/Plan.js)
// Monthly care plans store karta hai: Basic (₹999), Premium (₹1999), Family (₹2999).
// ============================================================

const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    durationDays: {
      type: Number,
      default: 30,
      min: 1,
    },
    credits: {
      type: Number,
      required: true,
      min: 1,
    },
    badge: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    features: [{ type: String, trim: true }],
    allowedCategories: [{ type: String, trim: true }],
    isActive: {
      type: Boolean,
      default: true,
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

module.exports = mongoose.model('Plan', planSchema);
