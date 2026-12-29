require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');

const INDIA_DEMO_VENDORS = [
  {
    email: 'delhi.ac@sevasetu.in',
    phone: '9811002201',
    name: 'Vikram Malhotra',
    locality: 'Delhi',
    address: 'Block B, Connaught Place, New Delhi',
    businessName: 'CoolAir India Experts',
    bio: 'Certified AC & appliance technicians serving Delhi NCR, Noida, Gurugram, and pan-India corporate clients.',
    experienceYears: 9,
    serviceAreas: ['Delhi', 'New Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'Faridabad', 'All India'],
    services: [
      {
        title: 'Split / Window AC Jet Foam Service',
        category: 'AC & Appliance',
        description:
          'Deep foam coil cleaning, drain tray flush, cooling pressure check, and filter sanitization for peak summer cooling.',
        price: 599,
        duration: 75,
        localities: ['Delhi', 'New Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'All India'],
      },
      {
        title: 'Refrigerator & Washing Machine Inspection',
        category: 'AC & Appliance',
        description:
          'Full diagnostic check, PCB troubleshooting, gasket inspection, and genuine spare part replacement advice.',
        price: 399,
        duration: 60,
        localities: ['Delhi', 'New Delhi', 'Noida', 'Gurugram', 'Faridabad'],
      },
    ],
  },
  {
    email: 'mumbai.wood@sevasetu.in',
    phone: '9811002202',
    name: 'Rohan Deshmukh',
    locality: 'Mumbai',
    address: 'Linking Road, Bandra West, Mumbai',
    businessName: 'CraftWood Home Studio',
    bio: 'Precision modular furniture assembly, door locks, wardrobe hinges, and custom carpentry across Mumbai & Pune.',
    experienceYears: 11,
    serviceAreas: ['Mumbai', 'Thane', 'Pune', 'Nashik', 'Surat', 'All India'],
    services: [
      {
        title: 'Door Lock, Hinge & Furniture Assembly',
        category: 'Carpentry',
        description:
          'Bed/wardrobe assembly, hydraulic hinge replacement, main door lock fitting, and drawer channel repair.',
        price: 499,
        duration: 90,
        localities: ['Mumbai', 'Thane', 'Pune', 'Nashik', 'All India'],
      },
      {
        title: 'Living Room Accent Wall Painting',
        category: 'Painting',
        description:
          'Smooth putty leveling, dust-free sanding, primer coat, and 2 coats of washable emulsion paint with furniture masking.',
        price: 2499,
        duration: 300,
        localities: ['Mumbai', 'Thane', 'Pune', 'Ahmedabad', 'Surat'],
      },
    ],
  },
  {
    email: 'blr.tutor@sevasetu.in',
    phone: '9811002203',
    name: 'Ananya Nair',
    locality: 'Bengaluru',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    businessName: 'BrightMinds India Tutors',
    bio: 'Experienced Maths, Science, and Coding mentors offering home & hybrid sessions across major Indian cities.',
    experienceYears: 7,
    serviceAreas: ['Bengaluru', 'Hyderabad', 'Chennai', 'Kochi', 'Coimbatore', 'All India'],
    services: [
      {
        title: '1-on-1 Maths & Science Home/Live Tuition',
        category: 'Tutor',
        description:
          'Personalized concept coaching for Classes 6–12 (CBSE/ICSE/State Board) with weekly practice tests and progress reports.',
        price: 649,
        duration: 90,
        localities: ['Bengaluru', 'Hyderabad', 'Chennai', 'Kochi', 'All India'],
      },
      {
        title: 'Full Home Electrical Safety Audit',
        category: 'Electrical',
        description:
          'Thermal hotspot check, earthing voltage verification, ELCB/MCB testing, and load balancing report for apartments.',
        price: 749,
        duration: 90,
        localities: ['Bengaluru', 'Hyderabad', 'Chennai', 'Mysuru', 'Coimbatore'],
      },
    ],
  },
  {
    email: 'jaipur.clean@sevasetu.in',
    phone: '9811002204',
    name: 'Kavita Rathore',
    locality: 'Jaipur',
    address: 'MI Road, C-Scheme, Jaipur',
    businessName: 'RoyalShine Services India',
    bio: 'Trusted housekeeping, sofa shampooing, and interior painting teams across Rajasthan & North India.',
    experienceYears: 6,
    serviceAreas: ['Jaipur', 'Jodhpur', 'Udaipur', 'Chandigarh', 'Lucknow', 'Dehradun', 'All India'],
    services: [
      {
        title: 'Sofa & Carpet Steam Shampooing',
        category: 'Cleaning',
        description:
          'Deep stain removal, dust-mite extraction, fabric-safe foam shampoo, and rapid dry finish for 5-seater sofas and rugs.',
        price: 899,
        duration: 120,
        localities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Chandigarh', 'Lucknow', 'Dehradun', 'All India'],
      },
      {
        title: 'Festive Room Makeover Painting',
        category: 'Painting',
        description:
          'Single bedroom refresh painting with low-odor eco emulsion, edge masking, and post-job floor cleanup.',
        price: 1899,
        duration: 240,
        localities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Indore', 'Bhopal'],
      },
    ],
  },
];

const seedIndia = async () => {
  try {
    await connectDB();
    console.log('Seeding All-India demo vendors & services (idempotent)...');

    const admin = await User.findOne({ role: 'admin' }).select('_id');
    let createdVendors = 0;
    let createdServices = 0;

    for (const v of INDIA_DEMO_VENDORS) {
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
            idNumberMasked: 'XXXXXXXX8899',
            kycSubmittedAt: new Date(),
            kycReviewedAt: new Date(),
            ...(admin ? { kycReviewedBy: admin._id } : {}),
          },
        });
        createdVendors += 1;
        console.log(`Created vendor: ${v.email} (${v.locality})`);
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
            localities: s.localities,
            isActive: true,
          });
          createdServices += 1;
        }
      }
    }

    const totalServices = await Service.countDocuments({ isActive: true });
    console.log(
      `Done! Created ${createdVendors} vendors & ${createdServices} services. Total active services: ${totalServices}`
    );
  } catch (err) {
    console.error('All-India seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedIndia();
