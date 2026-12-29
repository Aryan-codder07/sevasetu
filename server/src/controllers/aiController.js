// ============================================================
// AI Price Estimator Controller (controllers/aiController.js)
// Photo + category lekar Gemini Vision API se INR cost, time,
// urgency aur parts estimate nikalta hai + matching service link karta hai.
// ============================================================

const AIEstimate = require('../models/AIEstimate');
const Service = require('../models/Service');
const { estimateWithGeminiVision, isGeminiConfigured } = require('../utils/gemini');
const { uploadBufferToCloudinary } = require('../config/cloudinary');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// POST /api/ai/estimate (WOW Feature 1 — Gemini Vision API Price Estimator)
const estimateRepairCost = asyncHandler(async (req, res) => {
  const category = String(req.body.category || 'Plumbing').trim();
  const notes = String(req.body.notes || '').trim();

  if (!req.file) {
    throw new AppError('Please upload a clear photo of the issue.', 400);
  }

  let imageUrl = '';
  try {
    const uploaded = await uploadBufferToCloudinary(
      req.file.buffer,
      'sevasetu/ai-estimates',
      'image',
      req.file.mimetype
    );
    imageUrl = uploaded.url;
  } catch (err) {
    console.warn('AI estimate image store warning:', err.message);
  }

  const estimate = await estimateWithGeminiVision({
    buffer: req.file.buffer,
    mimeType: req.file.mimetype,
    category,
    notes,
  });

  // Find a matching active service in DB so "Book This Service Now" auto-links cleanly
  const matchedService = await Service.findOne({
    isActive: true,
    category: new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  })
    .sort({ bookingsCount: -1, avgRating: -1 })
    .select('_id title category price duration localities');

  const record = await AIEstimate.create({
    userId: req.user?._id || null,
    imageUrl,
    category,
    notes,
    problem: estimate.problem,
    estimatedPriceMin: estimate.estimatedPriceMin,
    estimatedPriceMax: estimate.estimatedPriceMax,
    timeRequired: estimate.time,
    urgency: estimate.urgency,
    partsNeeded: estimate.partsNeeded,
    suggestedService: matchedService?.title || estimate.suggestedService,
    provider: estimate.provider,
  });

  res.status(201).json({
    success: true,
    geminiLive: isGeminiConfigured(),
    estimate: {
      id: record._id,
      imageUrl: record.imageUrl,
      category: record.category,
      problem: record.problem,
      estimatedPriceMin: record.estimatedPriceMin,
      estimatedPriceMax: record.estimatedPriceMax,
      time: record.timeRequired,
      urgency: record.urgency,
      partsNeeded: record.partsNeeded,
      suggestedService: record.suggestedService,
      provider: record.provider,
      matchedService: matchedService || null,
    },
  });
});

// GET /api/ai/history
const getEstimateHistory = asyncHandler(async (req, res) => {
  const estimates = await AIEstimate.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(15);
  res.json({ success: true, estimates });
});

module.exports = {
  estimateRepairCost,
  getEstimateHistory,
};
