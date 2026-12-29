// ============================================================
// User Model / Schema (models/User.js)
// Customer, Vendor, aur Admin — teeno roles ek hi collection me store hote hain.
// Password save hone se pehle Bcrypt (12 rounds) se hash ho jata hai,
// aur toJSON() password/OTP fields ko API response se hide kar deta hai.
// ============================================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { USER_ROLES, KYC_STATUSES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'customer',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    locality: {
      type: String,
      trim: true,
      maxlength: [100, 'City / locality cannot exceed 100 characters'],
      default: 'Delhi',
    },
    profileImage: {
      type: String,
      default: '',
    },
    profileImagePublicId: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // Seva Coins Wallet & Referral System (WOW Feature 6)
    walletCoins: {
      type: Number,
      default: 0,
      min: 0,
    },
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Forgot Password via Email OTP
    resetOtpHash: {
      type: String,
      select: false,
    },
    resetOtpExpires: {
      type: Date,
      select: false,
    },
    resetOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    // Passwordless Login via Email / Phone OTP (Customer, Vendor & Admin)
    loginOtpHash: {
      type: String,
      select: false,
    },
    loginOtpExpires: {
      type: Date,
      select: false,
    },
    loginOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    loginOtpSentAt: {
      type: Date,
      select: false,
    },

    // Vendor-specific profile & KYC verification
    vendorProfile: {
      businessName: { type: String, trim: true, default: '' },
      bio: { type: String, trim: true, maxlength: 500, default: '' },
      experienceYears: { type: Number, min: 0, max: 60, default: 0 },
      serviceAreas: [{ type: String, trim: true }],
      kycStatus: {
        type: String,
        enum: KYC_STATUSES,
        default: 'not_submitted',
      },
      idType: { type: String, enum: ['', 'Aadhaar', 'PAN', 'Driving License', 'Voter ID'], default: '' },
      idNumberMasked: { type: String, trim: true, default: '' },
      idDocumentUrl: { type: String, default: '' },
      idDocumentPublicId: { type: String, default: '' },
      addressProofUrl: { type: String, default: '' },
      addressProofPublicId: { type: String, default: '' },
      kycSubmittedAt: { type: Date },
      kycReviewedAt: { type: Date },
      kycReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      kycRejectionReason: { type: String, default: '' },
      avgRating: { type: Number, default: 0, min: 0, max: 5 },
      numReviews: { type: Number, default: 0 },
      completedJobs: { type: Number, default: 0 },
      isAvailable: { type: Boolean, default: true },
      isEmergencyAvailable: { type: Boolean, default: true },
      liveLocation: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
        updatedAt: { type: Date, default: null },
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.resetOtpHash;
        delete ret.resetOtpExpires;
        delete ret.resetOtpAttempts;
        delete ret.loginOtpHash;
        delete ret.loginOtpExpires;
        delete ret.loginOtpAttempts;
        delete ret.loginOtpSentAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, 'vendorProfile.kycStatus': 1 });
userSchema.index({ locality: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.referralCode && this.name) {
    const prefix = String(this.name)
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 5) || 'SEVA';
    const rand = Math.floor(100 + Math.random() * 900);
    this.referralCode = `${prefix}${rand}`;
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
