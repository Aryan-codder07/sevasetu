require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');
const Coupon = require('./models/Coupon');

const seedData = async () => {
  try {
    await connectDB();
    console.log('Seeding SevaSetu database...');

    // 1. Seed Admin account
    const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@sevasetu.in').toLowerCase();
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: process.env.SEED_ADMIN_NAME || 'SevaSetu Admin',
        email: adminEmail,
        phone: process.env.SEED_ADMIN_PHONE || '9876543210',
        password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
        role: 'admin',
        address: 'SevaSetu HQ, Rajpur Road',
        locality: 'Rajpur Road',
      });
      console.log(`Created Admin: ${admin.email}`);
    } else {
      console.log(`Admin already exists: ${admin.email}`);
    }

    // 2. Seed sample Dehradun coupon codes (DOON50, WELCOME15)
    const coupons = [
      {
        code: 'DOON50',
        description: 'Flat ₹50 off on any Dehradun home service above ₹299',
        discountType: 'flat',
        discountValue: 50,
        minOrderAmount: 299,
        expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        usageLimit: 500,
        isActive: true,
        createdBy: admin._id,
      },
      {
        code: 'WELCOME15',
        description: '15% off up to ₹200 for new SevaSetu customers',
        discountType: 'percent',
        discountValue: 15,
        minOrderAmount: 499,
        maxDiscount: 200,
        expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
        usageLimit: 300,
        isActive: true,
        createdBy: admin._id,
      },
    ];

    for (const c of coupons) {
      await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true });
    }
    console.log('Seeded coupons: DOON50, WELCOME15');

    // 3. Seed approved sample Dehradun Vendors + Services (idempotent)
    const sampleVendors = [
      {
        email: 'plumber@sevasetu.in',
        phone: '9811001101',
        name: 'Rajesh Negi',
        locality: 'Rajpur Road',
        address: '14, Jakhan Chowk, Rajpur Road',
        businessName: 'Doon Rapid Plumbing',
        bio: '12+ years of residential & apartment plumbing across Rajpur Road, Jakhan, and Dalanwala.',
        experienceYears: 12,
        serviceAreas: ['Rajpur Road', 'Jakhan', 'Dalanwala', 'Hathibarkala', 'Karanpur'],
        services: [
          {
            title: 'Tap, Pipe Leakage & Drain Repair',
            category: 'Plumbing',
            description:
              'Complete leakage inspection, concealed pipe repair, kitchen sink blockage removal, and faucet replacement with 30-day workmanship guarantee.',
            price: 399,
            duration: 60,
          },
          {
            title: 'Bathroom Sanitary Fitting & Installation',
            category: 'Plumbing',
            description:
              'Professional installation of showers, western commodes, washbasins, geyser inlet lines, and water tank float valves.',
            price: 699,
            duration: 90,
          },
        ],
      },
      {
        email: 'electrician@sevasetu.in',
        phone: '9811001102',
        name: 'Amit Rawat',
        locality: 'Clement Town',
        address: 'Lane 4, Turner Road, Clement Town',
        businessName: 'Rawat Electrical Works',
        bio: 'ITI certified electrician specializing in inverter setup, MCB tripping, wiring, and smart home fixtures.',
        experienceYears: 8,
        serviceAreas: ['Clement Town', 'Turner Road', 'ISBT Dehradun', 'Subhash Nagar', 'Patel Nagar'],
        services: [
          {
            title: 'Switchboard, Fan & MCB Repair',
            category: 'Electrical',
            description:
              'Quick troubleshooting for short circuits, flickering lights, ceiling fan installation, regulator replacement, and modular switchboards.',
            price: 349,
            duration: 60,
          },
          {
            title: 'Inverter & Home Wiring Setup',
            category: 'Electrical',
            description:
              'Single/double battery inverter installation, earthing check, and safe load balancing for Dehradun power backups.',
            price: 899,
            duration: 120,
          },
        ],
      },
      {
        email: 'cleaning@sevasetu.in',
        phone: '9811001103',
        name: 'Priya Bisht',
        locality: 'GMS Road',
        address: 'Near Ballupur Flyover, GMS Road',
        businessName: 'SparkleDoon Home Care',
        bio: 'Eco-friendly deep cleaning experts for 1BHK/2BHK/3BHK homes, kitchens, and sofas across Dehradun.',
        experienceYears: 5,
        serviceAreas: ['GMS Road', 'Ballupur', 'Vasant Vihar', 'Prem Nagar', 'Race Course'],
        services: [
          {
            title: 'Full Kitchen & Bathroom Deep Cleaning',
            category: 'Cleaning',
            description:
              'Oil/grease descaling, chimney exterior wipe, tile grout scrubbing, sanitization, and fixture polishing with safe chemicals.',
            price: 1299,
            duration: 180,
          },
          {
            title: '2BHK Classic Home Deep Cleaning',
            category: 'Cleaning',
            description:
              'Complete floor machine scrubbing, dry dusting, window tracks, fans, balcony wash, and washroom disinfection.',
            price: 2199,
            duration: 240,
          },
        ],
      },
      {
        email: 'salon@sevasetu.in',
        phone: '9811001104',
        name: 'Meenakshi Joshi',
        locality: 'Race Course',
        address: 'Block C, Race Course',
        businessName: 'GlowAtHome Salon Dehradun',
        bio: 'Trained beautician offering hygienic at-home salon, grooming, facial, and bridal trial services.',
        experienceYears: 6,
        serviceAreas: ['Race Course', 'Dharampur', 'Dalanwala', 'Rajpur Road', 'Karanpur'],
        services: [
          {
            title: 'Classic Facial, Cleanup & Threading',
            category: 'Salon',
            description:
              'Relaxing fruit/herbal facial with single-use towels, gentle steam extraction, de-tan pack, and eyebrow threading.',
            price: 799,
            duration: 90,
          },
        ],
      },
    ];

    for (const v of sampleVendors) {
      let vendor = await User.findOne({ email: v.email });
      if (!vendor) {
        vendor = await User.create({
          name: v.name,
          email: v.email,
          phone: v.phone,
          password: 'Vendor@12345',
          role: 'vendor',
          address: v.address,
          locality: v.locality,
          vendorProfile: {
            businessName: v.businessName,
            bio: v.bio,
            experienceYears: v.experienceYears,
            serviceAreas: v.serviceAreas,
            kycStatus: 'approved',
            idType: 'Aadhaar',
            idNumberMasked: 'XXXXXXXX4321',
            kycSubmittedAt: new Date(),
            kycReviewedAt: new Date(),
            kycReviewedBy: admin._id,
          },
        });
        console.log(`Created approved vendor: ${v.email}`);
      }

      for (const s of v.services) {
        const exists = await Service.findOne({ vendorId: vendor._id, title: s.title });
        if (!exists) {
          await Service.create({
            vendorId: vendor._id,
            title: s.title,
            category: s.category,
            description: s.description,
            price: s.price,
            duration: s.duration,
            localities: v.serviceAreas,
            isActive: true,
          });
        }
      }
    }

    // 4. Seed sample Customer account
    const customerEmail = 'customer@sevasetu.in';
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (!existingCustomer) {
      await User.create({
        name: 'Aarav Verma',
        email: customerEmail,
        phone: '9822002201',
        password: 'Customer@12345',
        role: 'customer',
        address: '45, Subhash Road, Near Clock Tower',
        locality: 'Clock Tower (Paltan)',
      });
      console.log(`Created sample customer: ${customerEmail}`);
    }

    console.log('\nSevaSetu seed completed successfully!');
    console.log('Seeded credentials:');
    console.log(`  Admin:    ${adminEmail} / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@12345'}`);
    console.log('  Vendor:   plumber@sevasetu.in / Vendor@12345 (also electrician, cleaning, salon)');
    console.log('  Customer: customer@sevasetu.in / Customer@12345');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedData();
