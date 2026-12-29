// ============================================================
// Auth & Role Protection Middleware (middleware/auth.js)
// Middleware ek security guard hota hai jo route chalne se pehle
// check karta hai:
//   1. protect               -> User logged in hai ya nahi?
//   2. authorize(...)        -> User ka role sahi hai ya nahi?
//   3. requireApprovedVendor -> Vendor ka KYC Admin ne approve kiya hai?
// ============================================================

const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const { AppError, asyncHandler } = require('./errorHandler');

// Guard 1: Check JWT token & load logged-in user into req.user
const protect = asyncHandler(async (req, _res, next) => {
  let token;

  // Normal API requests header me "Bearer <token>" bhejti hain
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    // PDF invoice naye tab me download karte waqt token URL query se aata hai
    token = req.query.token;
  }

  // Token nahi mila -> 401 Unauthorized
  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  // Token verify karke user ki ID nikalo
  const decoded = verifyToken(token);
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated by admin.', 403);
  }

  // User data ko request me attach kar do taaki aage controller use kar sake
  req.user = user;
  next();
});

// Guard 2: Role check (example: authorize('admin') ya authorize('vendor', 'admin'))
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new AppError(`Access denied. Required role: ${roles.join(' or ')}.`, 403)
    );
  }
  return next();
};

// Guard 3: Sirf Admin KYC-approved vendor hi services publish kar sakta hai
const requireApprovedVendor = (req, _res, next) => {
  if (!req.user || req.user.role !== 'vendor') {
    return next(new AppError('Vendor access required.', 403));
  }
  if (req.user.vendorProfile?.kycStatus !== 'approved') {
    return next(
      new AppError(
        'Your KYC verification must be approved by an Admin before performing this action.',
        403
      )
    );
  }
  return next();
};

module.exports = {
  protect,
  authorize,
  requireApprovedVendor,
};
