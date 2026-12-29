// ============================================================
// Service Model / Schema (models/Service.js)
// Vendors ki list ki hui home services (price, duration, category,
// image URL, All-India cities/localities, average rating).
// ============================================================

const mongoose = require('mongoose');
const { SERVICE_CATEGORIES } = require('../config/constants');

const serviceSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: SERVICE_CATEGORIES,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1200, 'Description cannot exceed 1200 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [50, 'Minimum service price is ₹50'],
      max: [100000, 'Maximum service price is ₹1,00,000'],
    },
    duration: {
      type: Number,
      required: [true, 'Duration (in minutes) is required'],
      min: [15, 'Minimum duration is 15 minutes'],
      max: [720, 'Maximum duration is 12 hours'],
      default: 60,
    },
    localities: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one city or locality',
      },
    },
    image: {
      type: String,
      default: '',
    },
    imagePublicId: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avgRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    bookingsCount: {
      type: Number,
      default: 0,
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

serviceSchema.index({ title: 'text', description: 'text', category: 'text' });
serviceSchema.index({ localities: 1, category: 1, isActive: 1 });
serviceSchema.index({ price: 1 });

module.exports = mongoose.model('Service', serviceSchema);
