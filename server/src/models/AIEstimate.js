// ============================================================
// AI Price Estimate Model (models/AIEstimate.js)
// Gemini Vision AI dwara photo analyze karke diya gaya INR price estimate,
// urgency, required parts aur estimated time store karta hai.
// ============================================================

const mongoose = require('mongoose');

const aiEstimateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    problem: {
      type: String,
      required: true,
    },
    estimatedPriceMin: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedPriceMax: {
      type: Number,
      required: true,
      min: 0,
    },
    timeRequired: {
      type: String,
      required: true,
    },
    urgency: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    partsNeeded: [{ type: String }],
    suggestedService: {
      type: String,
      default: '',
    },
    provider: {
      type: String,
      enum: ['gemini', 'smart-fallback'],
      default: 'smart-fallback',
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

module.exports = mongoose.model('AIEstimate', aiEstimateSchema);
