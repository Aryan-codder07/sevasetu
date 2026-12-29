require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Review = require('./models/Review');
const ContactMessage = require('./models/ContactMessage');

const seedAnalytics = async () => {
  try {
    await connectDB();
    console.log('Seeding rich multi-month analytics data (idempotent)...');

    const customer = await User.findOne({ email: 'customer@sevasetu.in' });
    const services = await Service.find({ isActive: true });

    if (!customer || services.length === 0) {
      throw new Error('Run `npm run seed` first so customer & services exist.');
    }

    const demoPlans = [
      { code: 'SS-DEMO-0801', idx: 0, daysAgo: 135, status: 'Completed', method: 'razorpay', locality: 'Rajpur Road', coupon: null, rating: 5, comment: 'Very neat plumbing work near Jakhan! Arrived right on time.' },
      { code: 'SS-DEMO-0802', idx: 2, daysAgo: 122, status: 'Completed', method: 'cod', locality: 'Clement Town', coupon: 'DOON50', rating: 4, comment: 'Fixed MCB tripping quickly and explained safety checks.' },
      { code: 'SS-DEMO-0901', idx: 4, daysAgo: 102, status: 'Completed', method: 'razorpay', locality: 'GMS Road', coupon: 'WELCOME15', rating: 5, comment: 'Kitchen looks brand new after deep cleaning. Totally worth it!' },
      { code: 'SS-DEMO-0902', idx: 1, daysAgo: 90, status: 'Completed', method: 'razorpay', locality: 'Jakhan', coupon: null, rating: 5, comment: 'Installed bathroom fittings cleanly with zero leakage.' },
      { code: 'SS-DEMO-1001', idx: 6, daysAgo: 72, status: 'Completed', method: 'razorpay', locality: 'Race Course', coupon: 'DOON50', rating: 5, comment: 'Calm, hygienic at-home facial service!' },
      { code: 'SS-DEMO-1002', idx: 3, daysAgo: 60, status: 'Cancelled', method: 'razorpay', locality: 'Ballupur', coupon: null, rating: null },
      { code: 'SS-DEMO-1101', idx: 5, daysAgo: 44, status: 'Completed', method: 'razorpay', locality: 'Vasant Vihar', coupon: 'WELCOME15', rating: 5, comment: 'Full 2BHK deep clean before guests arrived — spotless floors!' },
      { code: 'SS-DEMO-1102', idx: 0, daysAgo: 32, status: 'Completed', method: 'cod', locality: 'Dalanwala', coupon: null, rating: 4, comment: 'Quick tap replacement, transparent pricing.' },
      { code: 'SS-DEMO-1103', idx: 2, daysAgo: 26, status: 'Completed', method: 'razorpay', locality: 'Patel Nagar', coupon: 'DOON50', rating: 5, comment: 'Awesome electrical service in Dehradun.' },
      { code: 'SS-DEMO-1201', idx: 4, daysAgo: 14, status: 'Completed', method: 'razorpay', locality: 'Rajpur Road', coupon: null, rating: 5, comment: 'Punctual team and eco-friendly products.' },
      { code: 'SS-DEMO-1202', idx: 6, daysAgo: 6, status: 'Accepted', method: 'razorpay', locality: 'Karanpur', coupon: 'DOON50', rating: null },
      { code: 'SS-DEMO-1203', idx: 1, daysAgo: 2, status: 'On-The-Way', method: 'cod', locality: 'Hathibarkala', coupon: null, rating: null },
    ];

    const slots = [
      '08:00 AM - 09:00 AM',
      '09:00 AM - 10:00 AM',
      '10:00 AM - 11:00 AM',
      '11:00 AM - 12:00 PM',
      '02:00 PM - 03:00 PM',
      '04:00 PM - 05:00 PM',
    ];

    let createdCount = 0;

    for (let i = 0; i < demoPlans.length; i += 1) {
      const p = demoPlans[i];
      const existing = await Booking.findOne({ bookingNumber: p.code });
      if (existing) continue;

      const svc = services[p.idx % services.length];
      const createdAt = new Date(Date.now() - p.daysAgo * 24 * 60 * 60 * 1000);
      const dateStr = createdAt.toISOString().split('T')[0];
      const slot = slots[i % slots.length];
      const baseAmount = svc.price;
      const discountAmount =
        p.coupon === 'DOON50'
          ? 50
          : p.coupon === 'WELCOME15'
          ? Math.min(200, Math.round(baseAmount * 0.15))
          : 0;
      const totalAmount = Math.max(1, baseAmount - discountAmount);
      const commissionAmount = Math.round(totalAmount * 0.1 * 100) / 100;
      const vendorPayoutAmount = Math.round((totalAmount - commissionAmount) * 100) / 100;
      const isTerminal = ['Completed', 'Cancelled'].includes(p.status);
      const paymentStatus =
        p.status === 'Cancelled'
          ? 'refunded'
          : p.method === 'cod'
          ? p.status === 'Completed'
            ? 'cod_collected'
            : 'cod_pending'
          : 'paid';

      const booking = new Booking({
        bookingNumber: p.code,
        customerId: customer._id,
        vendorId: svc.vendorId,
        serviceId: svc._id,
        date: dateStr,
        slot,
        slotLockKey: `${svc.vendorId.toString()}_${dateStr}_${slot}_${p.code}`,
        slotLockActive: !isTerminal,
        status: p.status,
        acceptDeadline: new Date(createdAt.getTime() + 5 * 60 * 1000),
        address: `Sample Lane ${i + 1}, ${p.locality}`,
        locality: p.locality,
        baseAmount,
        discountAmount,
        couponCode: p.coupon,
        totalAmount,
        commissionRate: 0.1,
        commissionAmount,
        vendorPayoutAmount,
        paymentMethod: p.method,
        paymentStatus,
        reviewed: Boolean(p.rating),
        statusHistory: [
          { status: 'Pending', updatedBy: 'customer', note: 'Seeded demo booking', timestamp: createdAt },
          { status: p.status, updatedBy: 'vendor', note: `Marked ${p.status}`, timestamp: new Date(createdAt.getTime() + 1800000) },
        ],
        createdAt,
        updatedAt: createdAt,
      });
      await booking.save();

      await Payment.create({
        bookingId: booking._id,
        customerId: customer._id,
        vendorId: svc.vendorId,
        invoiceNumber: `INV-${p.code}`,
        razorpayOrderId: p.method === 'razorpay' ? `order_demo_${p.code}` : '',
        razorpayPaymentId: p.method === 'razorpay' ? `pay_demo_${p.code}` : '',
        amount: totalAmount,
        commissionAmount,
        vendorPayoutAmount,
        method: p.method,
        paymentChannel: p.method === 'razorpay' ? (i % 2 === 0 ? 'upi' : 'card') : 'cod',
        status: paymentStatus,
        refundId: p.status === 'Cancelled' ? `rfnd_demo_${p.code}` : '',
        refundStatus: p.status === 'Cancelled' ? 'processed' : 'none',
        refundAmount: p.status === 'Cancelled' ? totalAmount : 0,
        paidAt: p.status === 'Completed' || p.method === 'razorpay' ? createdAt : null,
        refundedAt: p.status === 'Cancelled' ? new Date(createdAt.getTime() + 3600000) : null,
        createdAt,
        updatedAt: createdAt,
      });

      if (p.rating) {
        await Review.create({
          bookingId: booking._id,
          serviceId: svc._id,
          vendorId: svc.vendorId,
          customerId: customer._id,
          rating: p.rating,
          comment: p.comment || '',
          createdAt,
          updatedAt: createdAt,
        });
      }
      createdCount += 1;
    }

    // Recalculate service avg ratings from reviews
    for (const svc of services) {
      const agg = await Review.aggregate([
        { $match: { serviceId: svc._id } },
        { $group: { _id: '$serviceId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (agg.length) {
        await Service.findByIdAndUpdate(svc._id, {
          avgRating: Math.round(agg[0].avg * 10) / 10,
          numReviews: agg[0].count,
        });
      }
    }

    // Seed 2 sample contact inquiries if empty
    const inqCount = await ContactMessage.countDocuments();
    if (inqCount === 0) {
      await ContactMessage.insertMany([
        {
          name: 'Neha Rawat',
          email: 'neha.rawat@example.com',
          phone: '9837011223',
          subject: 'Local Dehradun Business Partnership',
          message:
            'Hi SevaSetu team, we run a 5-person AC repair team in Ballupur and would love to onboard as verified partners.',
          status: 'open',
        },
        {
          name: 'Vikram Bisht',
          email: 'vikram.bisht@example.com',
          phone: '9756099881',
          subject: 'Vendor KYC Verification Query',
          message:
            'I uploaded my Aadhaar proof yesterday evening. Please let me know when my vendor profile will be approved.',
          status: 'resolved',
        },
      ]);
      console.log('Seeded 2 sample Contact Inquiries.');
    }

    console.log(`Analytics seed complete! Added ${createdCount} multi-month bookings & payments.`);
  } catch (err) {
    console.error('Analytics seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAnalytics();
