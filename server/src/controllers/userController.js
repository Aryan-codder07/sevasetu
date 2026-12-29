// ============================================================
// User Controller (controllers/userController.js)
// Profile update (+ ImageKit avatar), Vendor KYC document submit,
// aur Vendor Available / Emergency ON-OFF toggle handle karta hai.
// ============================================================

const User = require('../models/User');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { emitNotification } = require('../socket');
const { sendKycStatusEmail } = require('../config/mailer');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError('User not found', 404);

  const { name, phone, address, locality, businessName, bio, experienceYears, serviceAreas } =
    req.body;

  if (name) user.name = name;
  if (phone && phone !== user.phone) {
    const exists = await User.findOne({ phone, _id: { $ne: user._id } });
    if (exists) throw new AppError('Phone number already in use.', 409);
    user.phone = phone;
  }
  if (address !== undefined) user.address = address;
  if (locality) user.locality = locality;

  if (user.role === 'vendor') {
    if (businessName !== undefined) user.vendorProfile.businessName = businessName;
    if (bio !== undefined) user.vendorProfile.bio = bio;
    if (experienceYears !== undefined) user.vendorProfile.experienceYears = Number(experienceYears);
    if (serviceAreas) {
      user.vendorProfile.serviceAreas = Array.isArray(serviceAreas)
        ? serviceAreas
        : String(serviceAreas)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
  }

  if (req.file) {
    if (user.profileImagePublicId) {
      await deleteFromCloudinary(user.profileImagePublicId);
    }
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'sevasetu/profiles', 'image');
    user.profileImage = uploaded.url;
    user.profileImagePublicId = uploaded.publicId;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

// POST /api/users/kyc (Vendor submits KYC documents to Cloudinary)
const submitKyc = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user || user.role !== 'vendor') {
    throw new AppError('Only vendors can submit KYC documents.', 403);
  }

  const { idType, idNumber, businessName, bio, experienceYears, serviceAreas } = req.body;
  const idFile = req.files?.idDocument?.[0];
  const addressFile = req.files?.addressProof?.[0];

  if (!idType) throw new AppError('ID document type is required.', 400);
  if (!idNumber || String(idNumber).trim().length < 4) {
    throw new AppError('Please enter a valid ID number.', 400);
  }
  if (!idFile && !user.vendorProfile.idDocumentUrl) {
    throw new AppError('Please upload your ID proof document.', 400);
  }

  if (idFile) {
    if (user.vendorProfile.idDocumentPublicId) {
      await deleteFromCloudinary(user.vendorProfile.idDocumentPublicId, 'auto');
    }
    const uploadedId = await uploadBufferToCloudinary(idFile.buffer, 'sevasetu/kyc', 'auto');
    user.vendorProfile.idDocumentUrl = uploadedId.url;
    user.vendorProfile.idDocumentPublicId = uploadedId.publicId;
  }

  if (addressFile) {
    if (user.vendorProfile.addressProofPublicId) {
      await deleteFromCloudinary(user.vendorProfile.addressProofPublicId, 'auto');
    }
    const uploadedAddr = await uploadBufferToCloudinary(addressFile.buffer, 'sevasetu/kyc', 'auto');
    user.vendorProfile.addressProofUrl = uploadedAddr.url;
    user.vendorProfile.addressProofPublicId = uploadedAddr.publicId;
  }

  // Mask ID number (store only last 4 chars for privacy/security)
  const cleanId = String(idNumber).trim();
  const masked =
    cleanId.length > 4
      ? `${'X'.repeat(cleanId.length - 4)}${cleanId.slice(-4)}`
      : cleanId;

  user.vendorProfile.idType = idType;
  user.vendorProfile.idNumberMasked = masked;
  if (businessName) user.vendorProfile.businessName = businessName;
  if (bio !== undefined) user.vendorProfile.bio = bio;
  if (experienceYears !== undefined) user.vendorProfile.experienceYears = Number(experienceYears);
  if (serviceAreas) {
    user.vendorProfile.serviceAreas = Array.isArray(serviceAreas)
      ? serviceAreas
      : JSON.parse(serviceAreas);
  }
  user.vendorProfile.kycStatus = 'pending';
  user.vendorProfile.kycSubmittedAt = new Date();
  user.vendorProfile.kycRejectionReason = '';

  await user.save();

  // Notify admins of new KYC submission
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id email name');
  for (const admin of admins) {
    await emitNotification({
      userId: admin._id,
      title: 'New Vendor KYC Submitted',
      message: `${user.vendorProfile.businessName || user.name} submitted KYC documents for approval.`,
      type: 'kyc',
    });
    void sendKycStatusEmail({
      to: admin.email,
      name: admin.name,
      businessName: user.vendorProfile.businessName || user.name,
      status: 'pending',
      isAdminAlert: true,
    });
  }

  // Send confirmation email to vendor
  void sendKycStatusEmail({
    to: user.email,
    name: user.name,
    businessName: user.vendorProfile.businessName,
    status: 'pending',
  });

  res.json({
    success: true,
    message: 'KYC documents submitted successfully. Waiting for Admin approval.',
    user,
  });
});

// PUT /api/users/availability (Vendor toggle Available & Emergency Available ON/OFF)
const updateAvailability = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user || user.role !== 'vendor') {
    throw new AppError('Only vendors can update availability status.', 403);
  }

  if (req.body.isAvailable !== undefined) {
    user.vendorProfile.isAvailable = Boolean(req.body.isAvailable);
  }
  if (req.body.isEmergencyAvailable !== undefined) {
    user.vendorProfile.isEmergencyAvailable = Boolean(req.body.isEmergencyAvailable);
  }
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: `Availability updated: ${user.vendorProfile.isAvailable ? 'Online' : 'Offline'}${
      user.vendorProfile.isEmergencyAvailable ? ' (Emergency Ready)' : ''
    }.`,
    vendorProfile: {
      isAvailable: user.vendorProfile.isAvailable,
      isEmergencyAvailable: user.vendorProfile.isEmergencyAvailable,
    },
    user,
  });
});

module.exports = {
  updateProfile,
  submitKyc,
  updateAvailability,
};
