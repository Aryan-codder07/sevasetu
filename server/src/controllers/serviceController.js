// ============================================================
// Service Controller (controllers/serviceController.js)
// Public All-India service search/filter/sort/pagination +
// KYC-approved vendor CRUD (Create, Update, Delete services).
// ============================================================

const Service = require('../models/Service');
const Review = require('../models/Review');
const User = require('../models/User');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const parseLocalities = (val) => {
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      // fall through to comma split
    }
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

// GET /api/services (FR6, FR7)
const getServices = asyncHandler(async (req, res) => {
  const {
    category,
    locality,
    search,
    minPrice,
    maxPrice,
    vendorId,
    sort = 'popular',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (category && category !== 'All') filter.category = category;
  if (locality && locality !== 'All' && locality !== 'All India') {
    const escaped = String(locality).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const locRegex = new RegExp(escaped, 'i');
    // Match services explicitly covering this city/locality or tagged "All India"
    filter.localities = { $in: [locRegex, /^all india$/i] };
  }
  if (vendorId) filter.vendorId = vendorId;

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }, { localities: regex }];
  }

  // Ensure only services from approved, active vendors show publicly
  const approvedVendors = await User.find({
    role: 'vendor',
    isActive: true,
    'vendorProfile.kycStatus': 'approved',
  }).select('_id');
  const approvedVendorIds = approvedVendors.map((v) => v._id);

  if (vendorId) {
    if (!approvedVendorIds.some((id) => id.toString() === String(vendorId))) {
      return res.json({
        success: true,
        services: [],
        pagination: { total: 0, page: 1, limit: Number(limit), pages: 0 },
      });
    }
  } else {
    filter.vendorId = { $in: approvedVendorIds };
  }

  let sortObj = { bookingsCount: -1, avgRating: -1, createdAt: -1 };
  if (sort === 'price_asc') sortObj = { price: 1 };
  else if (sort === 'price_desc') sortObj = { price: -1 };
  else if (sort === 'rating') sortObj = { avgRating: -1, numReviews: -1 };
  else if (sort === 'newest') sortObj = { createdAt: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate(
        'vendorId',
        'name profileImage locality vendorProfile.businessName vendorProfile.avgRating vendorProfile.numReviews vendorProfile.experienceYears vendorProfile.completedJobs vendorProfile.kycStatus'
      )
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Service.countDocuments(filter),
  ]);

  return res.json({
    success: true,
    services,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// GET /api/services/vendor/mine
const getMyVendorServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ vendorId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, services });
});

// GET /api/services/:id
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate(
    'vendorId',
    'name email phone profileImage locality vendorProfile.businessName vendorProfile.bio vendorProfile.experienceYears vendorProfile.avgRating vendorProfile.numReviews vendorProfile.completedJobs vendorProfile.kycStatus vendorProfile.serviceAreas'
  );

  if (!service) {
    throw new AppError('Service not found.', 404);
  }

  const reviews = await Review.find({ serviceId: service._id })
    .populate('customerId', 'name profileImage locality')
    .sort({ createdAt: -1 })
    .limit(25);

  res.json({
    success: true,
    service,
    reviews,
  });
});

// POST /api/services (FR5 - requires approved vendor)
const createService = asyncHandler(async (req, res) => {
  const { title, category, description, price, duration, localities } = req.body;
  const parsedLocalities = parseLocalities(localities);

  if (!parsedLocalities.length) {
    throw new AppError('Please select at least one city or locality.', 400);
  }

  let image = '';
  let imagePublicId = '';
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'sevasetu/services', 'image');
    image = uploaded.url;
    imagePublicId = uploaded.publicId;
  }

  const service = await Service.create({
    vendorId: req.user._id,
    title,
    category,
    description,
    price: Number(price),
    duration: Number(duration || 60),
    localities: parsedLocalities,
    image,
    imagePublicId,
  });

  res.status(201).json({
    success: true,
    message: 'Service published successfully!',
    service,
  });
});

// PUT /api/services/:id (FR5)
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found.', 404);

  if (service.vendorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to edit this service.', 403);
  }

  const { title, category, description, price, duration, localities, isActive } = req.body;
  if (title !== undefined) service.title = title;
  if (category !== undefined) service.category = category;
  if (description !== undefined) service.description = description;
  if (price !== undefined) service.price = Number(price);
  if (duration !== undefined) service.duration = Number(duration);
  if (isActive !== undefined) {
    service.isActive = isActive === true || isActive === 'true';
  }
  if (localities !== undefined) {
    const parsed = parseLocalities(localities);
    if (!parsed.length) throw new AppError('Select at least one locality.', 400);
    service.localities = parsed;
  }

  if (req.file) {
    if (service.imagePublicId) {
      await deleteFromCloudinary(service.imagePublicId);
    }
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'sevasetu/services', 'image');
    service.image = uploaded.url;
    service.imagePublicId = uploaded.publicId;
  }

  await service.save();

  res.json({
    success: true,
    message: 'Service updated successfully.',
    service,
  });
});

// DELETE /api/services/:id (FR5)
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found.', 404);

  if (service.vendorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to delete this service.', 403);
  }

  if (service.imagePublicId) {
    await deleteFromCloudinary(service.imagePublicId);
  }

  await service.deleteOne();

  res.json({
    success: true,
    message: 'Service deleted successfully.',
  });
});

module.exports = {
  getServices,
  getMyVendorServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};
