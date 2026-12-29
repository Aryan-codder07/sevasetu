require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Plan = require('./models/Plan');
const User = require('./models/User');
const Service = require('./models/Service');
const WalletTransaction = require('./models/WalletTransaction');

const PLANS = [
  {
    name: 'Basic',
    slug: 'basic',
    price: 999,
    durationDays: 30,
    credits: 5,
    badge: 'Starter',
    description: 'Perfect for compact homes needing routine monthly upkeep.',
    features: [
      '4 Regular Home Cleaning Visits',
      '1 AC Checkup & Filter Service',
      'Locked priority time slots',
      'Instant GST PDF Invoices',
    ],
    allowedCategories: ['Cleaning', 'AC & Appliance'],
    isActive: true,
  },
  {
    name: 'Premium',
    slug: 'premium',
    price: 1999,
    durationDays: 30,
    credits: 10,
    badge: 'Most Popular',
    description: 'Best value for families with frequent electrical & plumbing care.',
    features: [
      'Unlimited Plumber & Electrician Visits (up to 8 credits)',
      '2 Full Deep Cleaning Sessions',
      'Free 5-Min Video Consultations',
      '2× Seva Coins on completed jobs',
    ],
    allowedCategories: ['Plumbing', 'Electrical', 'Cleaning', 'AC & Appliance'],
    isActive: true,
  },
  {
    name: 'Family',
    slug: 'family',
    price: 2999,
    durationDays: 30,
    credits: 20,
    badge: 'All-Access',
    description: 'Complete peace of mind across all SevaSetu home service categories.',
    features: [
      '20 Service Credits Across All Categories',
      'Priority 30-Min Emergency Support',
      'Free Before & After Photo Audit',
      'Dedicated Support Desk',
    ],
    allowedCategories: [],
    isActive: true,
  },
];

const seedWow = async () => {
  try {
    await connectDB();
    console.log('Seeding SevaSetu WOW features (AMC Plans + Referral Codes)...');

    for (const p of PLANS) {
      await Plan.updateOne({ slug: p.slug }, { $set: p }, { upsert: true });
    }
    console.log(`Upserted ${PLANS.length} AMC subscription plans.`);

    // Backfill referral codes & give existing customer accounts 150 starter Seva Coins if 0
    const users = await User.find({});
    let updatedUsers = 0;
    for (const u of users) {
      let dirty = false;
      if (!u.referralCode) {
        const prefix =
          String(u.name || 'SEVA')
            .replace(/[^a-zA-Z]/g, '')
            .toUpperCase()
            .slice(0, 5) || 'SEVA';
        u.referralCode = `${prefix}${Math.floor(100 + Math.random() * 900)}`;
        dirty = true;
      }
      if (u.role === 'vendor') {
        if (u.vendorProfile.isAvailable === undefined) {
          u.vendorProfile.isAvailable = true;
          dirty = true;
        }
        if (u.vendorProfile.isEmergencyAvailable === undefined) {
          u.vendorProfile.isEmergencyAvailable = true;
          dirty = true;
        }
      }
      if (u.role === 'customer' && (!u.walletCoins || u.walletCoins === 0)) {
        const hasTx = await WalletTransaction.exists({ userId: u._id });
        if (!hasTx) {
          u.walletCoins = 150;
          await WalletTransaction.create({
            userId: u._id,
            type: 'credit',
            amount: 150,
            reason: 'Welcome Seva Coins bonus!',
            source: 'bonus',
            balanceAfter: 150,
          });
          dirty = true;
        }
      }
      if (dirty) {
        await u.save({ validateBeforeSave: false });
        updatedUsers += 1;
      }
    }

    console.log(`Updated ${updatedUsers} existing user(s) with referral codes & wallet coins.`);

    // Seed 1 verified service for each of the 6 newly expanded categories (idempotent)
    const admin = await User.findOne({ role: 'admin' }).select('_id');
    const EXTRA_CATEGORY_SEEDS = [
      {
        email: 'tiffin.india@sevasetu.in',
        phone: '9811003301',
        name: 'Sunita Sharma',
        locality: 'Lucknow',
        businessName: 'GharKaSwad Tiffin Kitchen',
        bio: 'Hygienic homestyle North & South Indian daily tiffin meals prepared fresh every morning.',
        experienceYears: 8,
        title: 'Fresh Homestyle Daily Tiffin (Lunch & Dinner)',
        category: 'Tiffin',
        description:
          'Balanced veg meal box with 4 phulkas, dal tadka, seasonal sabzi, jeera rice, salad & pickle. Zero preservatives.',
        price: 199,
        duration: 45,
        localities: ['Lucknow', 'Delhi', 'Noida', 'Dehradun', 'All India'],
      },
      {
        email: 'petcare.india@sevasetu.in',
        phone: '9811003302',
        name: 'Kabir Verma',
        locality: 'Pune',
        businessName: 'PawsJoy Pet Care',
        bio: 'Certified pet groomers and walkers offering stress-free doorstep baths, nail trims & boarding.',
        experienceYears: 5,
        title: 'Full Dog Bath, Grooming & Nail Trim at Home',
        category: 'Pet Care',
        description:
          'Gentle tick-free medicated bath, blow dry, ear cleaning, brushing, and paw trim using vet-safe shampoos.',
        price: 799,
        duration: 90,
        localities: ['Pune', 'Mumbai', 'Bengaluru', 'Hyderabad', 'All India'],
      },
      {
        email: 'driver.india@sevasetu.in',
        phone: '9811003303',
        name: 'Manoj Singh',
        locality: 'Chandigarh',
        businessName: 'SafeWheel Drivers India',
        bio: 'Police-verified on-demand chauffeurs for city errands, airport drops, and outstation trips.',
        experienceYears: 10,
        title: 'On-Demand Verified Driver (4-Hour City Slot)',
        category: 'Driver',
        description:
          'Experienced manual & automatic car driver for office commute, hospital visits, shopping, or airport pickup/drop.',
        price: 499,
        duration: 240,
        localities: ['Chandigarh', 'Delhi', 'Gurugram', 'Dehradun', 'All India'],
      },
      {
        email: 'puja.india@sevasetu.in',
        phone: '9811003304',
        name: 'Pandit Vivek Mishra',
        locality: 'Varanasi',
        businessName: 'VedicSetu Puja Services',
        bio: 'Experienced Acharya performing Griha Pravesh, Satyanarayan Katha, and festival rituals across India.',
        experienceYears: 14,
        title: 'Griha Pravesh & Satyanarayan Puja (With Samagri)',
        category: 'Puja',
        description:
          'Complete Vedic ritual guided by certified Pandit ji including havan vidhi, kalash sthapana & basic samagri checklist.',
        price: 2100,
        duration: 180,
        localities: ['Varanasi', 'Lucknow', 'Delhi', 'Jaipur', 'Dehradun', 'All India'],
      },
      {
        email: 'tech.india@sevasetu.in',
        phone: '9811003305',
        name: 'Arjun Kulkarni',
        locality: 'Hyderabad',
        businessName: 'ByteFix Tech Experts',
        bio: 'Doorstep laptop repair, Wi-Fi router optimization, CCTV installation & smart TV setup.',
        experienceYears: 6,
        title: 'Laptop Tune-Up, OS Setup & Wi-Fi Optimization',
        category: 'Tech',
        description:
          'Virus cleanup, SSD/RAM upgrade guidance, printer/router setup, and complete smart home Wi-Fi troubleshooting.',
        price: 549,
        duration: 75,
        localities: ['Hyderabad', 'Bengaluru', 'Pune', 'Chennai', 'All India'],
      },
      {
        email: 'shifting.india@sevasetu.in',
        phone: '9811003306',
        name: 'Deepak Yadav',
        locality: 'Ahmedabad',
        businessName: 'SwiftMove Packers & Shifting',
        bio: 'Safe bubble-wrap packing, loading, and local/intercity house shifting across India.',
        experienceYears: 9,
        title: '1BHK Local Shifting & Safe Packing Service',
        category: 'Shifting',
        description:
          'Trained crew with multi-layer bubble wrap, cartons, dismantling/reassembly of beds, and mini-truck transport.',
        price: 3499,
        duration: 300,
        localities: ['Ahmedabad', 'Surat', 'Mumbai', 'Delhi', 'Jaipur', 'All India'],
      },
    ];

    let createdExtra = 0;
    for (const item of EXTRA_CATEGORY_SEEDS) {
      let vendor = await User.findOne({ email: item.email });
      if (!vendor) {
        vendor = await User.create({
          name: item.name,
          email: item.email,
          phone: item.phone,
          password: 'Vendor@12345',
          role: 'vendor',
          address: `${item.businessName}, ${item.locality}`,
          locality: item.locality,
          vendorProfile: {
            businessName: item.businessName,
            bio: item.bio,
            experienceYears: item.experienceYears,
            serviceAreas: item.localities,
            kycStatus: 'approved',
            isAvailable: true,
            isEmergencyAvailable: true,
            idType: 'Aadhaar',
            idNumberMasked: 'XXXXXXXX7744',
            kycSubmittedAt: new Date(),
            kycReviewedAt: new Date(),
            ...(admin ? { kycReviewedBy: admin._id } : {}),
          },
        });
      }

      const exists = await Service.findOne({ vendorId: vendor._id, title: item.title });
      if (!exists) {
        await Service.create({
          vendorId: vendor._id,
          title: item.title,
          category: item.category,
          description: item.description,
          price: item.price,
          duration: item.duration,
          localities: item.localities,
          isActive: true,
        });
        createdExtra += 1;
      }
    }

    const totalServices = await Service.countDocuments({ isActive: true });
    console.log(`Created ${createdExtra} new category service(s). Total active services: ${totalServices}`);
  } catch (err) {
    console.error('WOW seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedWow();
