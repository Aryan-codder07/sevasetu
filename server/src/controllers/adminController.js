// ============================================================
// Admin Controller (controllers/adminController.js)
// Platform analytics (MongoDB aggregation charts), Users management,
// Vendor KYC Approve/Reject queue, Coupon CRUD, aur All Bookings list.
// ============================================================

const User = require('../models/User');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const { emitNotification } = require('../socket');
const { sendKycStatusEmail } = require('../config/mailer');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/admin/analytics (FR23)
const getAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalCustomers,
    totalVendors,
    pendingKycVendors,
    approvedVendors,
    totalServices,
    totalBookings,
    bookingStatusAgg,
    revenueAgg,
    monthlyAgg,
    categoryAgg,
  ] = await Promise.all([
    User.countDocuments({ role: { $ne: 'admin' } }),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'vendor' }),
    User.countDocuments({ role: 'vendor', 'vendorProfile.kycStatus': 'pending' }),
    User.countDocuments({ role: 'vendor', 'vendorProfile.kycStatus': 'approved' }),
    Service.countDocuments(),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: null,
          totalGMV: { $sum: '$totalAmount' },
          totalCommission: { $sum: '$commissionAmount' },
          totalVendorPayout: { $sum: '$vendorPayoutAmount' },
        },
      },
    ]),
    Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          bookings: { $sum: 1 },
          revenue: {
            $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0] },
          },
          commission: {
            $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$commissionAmount', 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Booking.aggregate([
      {
        $lookup: {
          from: 'services',
          localField: 'serviceId',
          foreignField: '_id',
          as: 'service',
        },
      },
      { $unwind: '$service' },
      {
        $group: {
          _id: '$service.category',
          bookings: { $sum: 1 },
          revenue: {
            $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0] },
          },
        },
      },
      { $sort: { bookings: -1 } },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrend = monthlyAgg.map((m) => ({
    month: `${monthNames[m._id.month - 1]} ${String(m._id.year).slice(-2)}`,
    bookings: m.bookings,
    revenue: Math.round(m.revenue),
    commission: Math.round(m.commission),
  }));

  const statusBreakdown = bookingStatusAgg.map((s) => ({
    status: s._id,
    count: s.count,
  }));

  const categoryBreakdown = categoryAgg.map((c) => ({
    category: c._id,
    bookings: c.bookings,
    revenue: Math.round(c.revenue),
  }));

  const recentPayments = await Payment.find()
    .populate('customerId', 'name email')
    .populate('bookingId', 'bookingNumber status')
    .sort({ createdAt: -1 })
    .limit(10);

  res.json({
    success: true,
    summary: {
      totalUsers,
      totalCustomers,
      totalVendors,
      pendingKycVendors,
      approvedVendors,
      totalServices,
      totalBookings,
      totalGMV: Math.round((revenueAgg[0]?.totalGMV || 0) * 100) / 100,
      totalCommission: Math.round((revenueAgg[0]?.totalCommission || 0) * 100) / 100,
      totalVendorPayout: Math.round((revenueAgg[0]?.totalVendorPayout || 0) * 100) / 100,
    },
    charts: {
      monthlyTrend,
      statusBreakdown,
      categoryBreakdown,
    },
    recentPayments,
  });
});

// GET /api/admin/users
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { locality: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, users });
});

// PUT /api/admin/users/:id/toggle-active
const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'admin') {
    throw new AppError('Cannot deactivate another admin account.', 400);
  }
  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    user,
  });
});

// GET /api/admin/vendors/kyc (FR22)
const getVendorKycList = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { role: 'vendor' };
  if (status && status !== 'all') {
    filter['vendorProfile.kycStatus'] = status;
  }

  const vendors = await User.find(filter).sort({
    'vendorProfile.kycSubmittedAt': -1,
    createdAt: -1,
  });

  res.json({ success: true, vendors });
});

// PUT /api/admin/vendors/:id/kyc (FR22)
const reviewVendorKyc = asyncHandler(async (req, res) => {
  const { action, reason } = req.body; // action: 'approve' | 'reject'
  if (!['approve', 'reject'].includes(action)) {
    throw new AppError('Action must be "approve" or "reject".', 400);
  }

  const vendor = await User.findOne({ _id: req.params.id, role: 'vendor' });
  if (!vendor) throw new AppError('Vendor not found.', 404);

  vendor.vendorProfile.kycStatus = action === 'approve' ? 'approved' : 'rejected';
  vendor.vendorProfile.kycReviewedAt = new Date();
  vendor.vendorProfile.kycReviewedBy = req.user._id;
  vendor.vendorProfile.kycRejectionReason = action === 'reject' ? reason || 'Documents unclear or incomplete' : '';
  await vendor.save();

  await emitNotification({
    userId: vendor._id,
    title: action === 'approve' ? 'KYC Approved! 🎉' : 'KYC Rejected',
    message:
      action === 'approve'
        ? 'Your vendor KYC has been approved. You can now add services and accept bookings on SevaSetu!'
        : `Your KYC was rejected: ${vendor.vendorProfile.kycRejectionReason}. Please re-submit valid documents.`,
    type: 'kyc',
  });

  void sendKycStatusEmail({
    to: vendor.email,
    name: vendor.name,
    businessName: vendor.vendorProfile?.businessName,
    status: vendor.vendorProfile.kycStatus,
    reason: vendor.vendorProfile.kycRejectionReason,
  });

  res.json({
    success: true,
    message: `Vendor KYC ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
    vendor,
  });
});

// GET /api/admin/coupons (FR24)
const getAllCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

// POST /api/admin/coupons (FR24)
const createCoupon = asyncHandler(async (req, res) => {
  const {
    code,
    description,
    discountType,
    discountValue,
    minOrderAmount,
    maxDiscount,
    expiryDate,
    usageLimit,
  } = req.body;

  const coupon = await Coupon.create({
    code: String(code).trim().toUpperCase(),
    description: description || '',
    discountType,
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount || 0),
    maxDiscount: maxDiscount ? Number(maxDiscount) : null,
    expiryDate: new Date(expiryDate),
    usageLimit: Number(usageLimit || 100),
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: `Coupon "${coupon.code}" created successfully!`,
    coupon,
  });
});

// PUT /api/admin/coupons/:id/toggle
const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError('Coupon not found.', 404);
  coupon.isActive = !coupon.isActive;
  await coupon.save();

  res.json({
    success: true,
    message: `Coupon ${coupon.code} ${coupon.isActive ? 'enabled' : 'disabled'}.`,
    coupon,
  });
});

// DELETE /api/admin/coupons/:id
const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new AppError('Coupon not found.', 404);
  res.json({ success: true, message: `Coupon ${coupon.code} deleted.` });
});

// GET /api/admin/bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status && status !== 'All' ? { status } : {};

  const bookings = await Booking.find(filter)
    .populate('serviceId', 'title category price')
    .populate('customerId', 'name email phone locality')
    .populate('vendorId', 'name email phone vendorProfile.businessName')
    .sort({ createdAt: -1 })
    .limit(200);

  res.json({ success: true, bookings });
});

module.exports = {
  getAnalytics,
  getAllUsers,
  toggleUserActive,
  getVendorKycList,
  reviewVendorKyc,
  getAllCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
  getAllBookings,
};
