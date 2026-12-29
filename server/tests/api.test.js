const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { Writable } = require('node:stream');

// Configure isolated test environment before importing app/helpers
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_automated_suite_32chars_min';
process.env.JWT_EXPIRES_IN = '24h';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_whsec_sevasetu_12345';

const app = require('../src/app');
const { signToken, verifyToken } = require('../src/utils/jwt');
const { roundCurrency } = require('../src/utils/pricing');
const { generateInvoicePdf } = require('../src/utils/invoice');
const {
  VALID_VENDOR_TRANSITIONS,
  CANCELLABLE_CUSTOMER_STATUSES,
  ADMIN_COMMISSION_RATE,
  BOOKING_ACCEPT_TIMEOUT_MINUTES,
  DEHRADUN_LOCALITIES,
  SERVICE_CATEGORIES,
  TIME_SLOTS,
} = require('../src/config/constants');
const Booking = require('../src/models/Booking');
const User = require('../src/models/User');

describe('SevaSetu Backend Automated Test Suite', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns 200 and All India service info', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.service, 'SevaSetu API');
    assert.equal(body.city, 'All India');
  });

  it('GET /api/meta exposes SRS constants and integration flags', async () => {
    const res = await fetch(`${baseUrl}/api/meta`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.scope, 'All India');
    assert.equal(body.commissionRate, 0.1);
    assert.equal(body.bookingAcceptTimeoutMinutes, 5);
    assert.ok(body.categories.includes('Plumbing'));
    assert.ok(body.cities.includes('Mumbai'));
    assert.ok(body.cities.includes('Delhi'));
    assert.ok(body.cities.includes('Dehradun'));
    assert.ok(body.localities.includes('Rajpur Road'));
    assert.ok(body.localities.includes('Clement Town'));
    assert.equal(typeof body.integrations.razorpayWebhook, 'boolean');
    assert.equal(body.integrations.razorpayWebhook, true);
    assert.equal(typeof body.integrations.gemini, 'boolean');
    assert.equal(body.categories.length, 14);
    assert.ok(body.categories.includes('Tiffin'));
    assert.ok(body.categories.includes('Shifting'));
  });

  it('GET /api/openapi.json and GET /api/docs serve API docs cleanly', async () => {
    const specRes = await fetch(`${baseUrl}/api/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.ok(spec.paths['/api/bookings']);
    assert.ok(spec.paths['/api/payment/webhook']);

    const docsRes = await fetch(`${baseUrl}/api/docs`);
    assert.equal(docsRes.status, 200);
    const html = await docsRes.text();
    assert.ok(html.includes('swagger-ui'));
  });

  it('Unknown route returns structured 404 JSON', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/);
  });

  it('Protected endpoints reject unauthenticated requests with 401', async () => {
    const endpoints = [
      '/api/auth/me',
      '/api/bookings/my',
      '/api/notifications',
      '/api/admin/analytics',
      '/api/payment/my',
      '/api/wallet',
      '/api/plans/my',
    ];
    for (const path of endpoints) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}`);
    }
  });

  it('WOW feature endpoints enforce auth and image validation', async () => {
    const aiNoFile = await fetch(`${baseUrl}/api/ai/estimate`, { method: 'POST' });
    assert.equal(aiNoFile.status, 400);

    for (const path of [
      '/api/bookings/emergency',
      '/api/bookings/match-vendor',
      '/api/video/create-room',
      '/api/referral/apply',
    ]) {
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 401, `Expected 401 for ${path}`);
    }
  });

  it('Seva Coins max 20% redemption helper works accurately', () => {
    const { calculateMaxCoinRedemption } = require('../src/utils/wallet');
    assert.equal(calculateMaxCoinRedemption(500, 300), 100); // 20% cap of ₹500
    assert.equal(calculateMaxCoinRedemption(500, 60), 60); // balance-limited
    assert.equal(calculateMaxCoinRedemption(1000, 250), 200);
    assert.equal(calculateMaxCoinRedemption(0, 200), 0);
  });

  it('POST /api/auth/register enforces Email + valid 10-digit Indian phone + password (FR1)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'bad-email',
        phone: '12345',
        password: '123',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 2);
  });

  it('POST /api/auth/login requires password (FR2)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'customer@sevasetu.in' }),
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/auth/login-otp/send and /verify validate email and 6-digit OTP', async () => {
    const missingEmailSend = await fetch(`${baseUrl}/api/auth/login-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missingEmailSend.status, 400);

    const badEmailSend = await fetch(`${baseUrl}/api/auth/login-otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'not-an-email' }),
    });
    assert.equal(badEmailSend.status, 400);

    const badVerify = await fetch(`${baseUrl}/api/auth/login-otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'customer@sevasetu.in', otp: '12' }),
    });
    assert.equal(badVerify.status, 400);
  });

  it('POST /api/payment/webhook rejects missing or tampered signatures with 400', async () => {
    const payload = JSON.stringify({ event: 'payment.captured', payload: {} });

    const missingRes = await fetch(`${baseUrl}/api/payment/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    assert.equal(missingRes.status, 400);

    const badRes = await fetch(`${baseUrl}/api/payment/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'deadbeef_invalid_sig',
      },
      body: payload,
    });
    assert.equal(badRes.status, 400);
  });

  it('POST /api/payment/webhook accepts valid HMAC-SHA256 signature for unhandled events', async () => {
    const payload = JSON.stringify({ event: 'order.paid.noop', payload: {} });
    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');

    const res = await fetch(`${baseUrl}/api/payment/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': sig,
      },
      body: payload,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.received, true);
    assert.equal(body.event, 'order.paid.noop');
  });

  it('JWT helper signs and verifies 24h tokens accurately (FR2)', () => {
    const fakeUser = { _id: '507f1f77bcf86cd799439011', role: 'customer', email: 'a@b.com' };
    const token = signToken(fakeUser);
    const decoded = verifyToken(token);
    assert.equal(decoded.id, fakeUser._id);
    assert.equal(decoded.role, 'customer');
    assert.equal(decoded.exp - decoded.iat, 24 * 60 * 60);
  });

  it('Pricing math & business rules enforce 10% admin commission / 90% payout (FR19)', () => {
    const base = 399;
    const discount = 50; // DOON50
    const total = roundCurrency(base - discount);
    const commission = roundCurrency(total * ADMIN_COMMISSION_RATE);
    const payout = roundCurrency(total - commission);
    assert.equal(total, 349);
    assert.equal(commission, 34.9);
    assert.equal(payout, 314.1);
    assert.equal(roundCurrency(commission + payout), total);
    assert.equal(BOOKING_ACCEPT_TIMEOUT_MINUTES, 5);
  });

  it('Booking schema defines atomic unique partial index on slotLockKey (FR9)', () => {
    const indexes = Booking.schema.indexes();
    const lockIndex = indexes.find(([fields]) => fields.slotLockKey === 1);
    assert.ok(lockIndex, 'slotLockKey index must exist');
    assert.equal(lockIndex[1].unique, true);
    assert.deepEqual(lockIndex[1].partialFilterExpression, { slotLockActive: true });
  });

  it('Booking state transition rules prevent invalid vendor & customer transitions (FR11, FR12)', () => {
    assert.ok(VALID_VENDOR_TRANSITIONS.Pending.includes('Accepted'));
    assert.ok(VALID_VENDOR_TRANSITIONS.Pending.includes('Cancelled'));
    assert.equal(VALID_VENDOR_TRANSITIONS.Pending.includes('Completed'), false);
    assert.deepEqual(VALID_VENDOR_TRANSITIONS.Completed, []);
    assert.deepEqual(VALID_VENDOR_TRANSITIONS.Cancelled, []);

    // Customer cannot cancel once In-Progress or Completed
    assert.ok(CANCELLABLE_CUSTOMER_STATUSES.includes('Pending'));
    assert.ok(CANCELLABLE_CUSTOMER_STATUSES.includes('Accepted'));
    assert.ok(CANCELLABLE_CUSTOMER_STATUSES.includes('On-The-Way'));
    assert.equal(CANCELLABLE_CUSTOMER_STATUSES.includes('In-Progress'), false);
    assert.equal(CANCELLABLE_CUSTOMER_STATUSES.includes('Completed'), false);
  });

  it('User schema accepts any Indian city/locality and strips secrets', () => {
    const u = new User({
      name: 'Test User',
      email: 'test@sevasetu.in',
      phone: '9876543210',
      password: 'Password@123',
      locality: 'Varanasi',
      resetOtpHash: 'secret-hash',
      loginOtpHash: 'secret-login-hash',
      loginOtpSentAt: new Date(),
    });
    assert.equal(u.validateSync(), undefined);
    assert.equal(u.locality, 'Varanasi');
    const json = u.toJSON();
    assert.equal('password' in json, false);
    assert.equal('resetOtpHash' in json, false);
    assert.equal('resetOtpExpires' in json, false);
    assert.equal('loginOtpHash' in json, false);
    assert.equal('loginOtpExpires' in json, false);
    assert.equal('loginOtpAttempts' in json, false);
    assert.equal('loginOtpSentAt' in json, false);
  });

  it('Dehradun constants include expected categories, localities, and slots', () => {
    assert.ok(SERVICE_CATEGORIES.length >= 6);
    assert.ok(DEHRADUN_LOCALITIES.length >= 10);
    assert.ok(TIME_SLOTS.includes('10:00 AM - 11:00 AM'));
  });

  it('POST /api/contact validates required fields cleanly', async () => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', subject: 'Hi', message: 'short' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  it('PDFKit invoice generator produces a valid PDF binary (FR18)', async () => {
    const chunks = [];
    const mockRes = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(chunk);
        cb();
      },
    });
    mockRes.setHeader = () => {};

    await new Promise((resolve, reject) => {
      mockRes.on('finish', resolve);
      mockRes.on('error', reject);
      generateInvoicePdf(
        {
          booking: {
            bookingNumber: 'SS-TEST-001',
            date: '2026-12-25',
            slot: '10:00 AM - 11:00 AM',
            status: 'Completed',
            paymentMethod: 'razorpay',
            paymentStatus: 'paid',
            address: '14 Rajpur Rd',
            locality: 'Rajpur Road',
            baseAmount: 399,
            discountAmount: 50,
            couponCode: 'DOON50',
            totalAmount: 349,
            commissionRate: 0.1,
            commissionAmount: 34.9,
            vendorPayoutAmount: 314.1,
          },
          payment: {
            invoiceNumber: 'INV-SS-TEST-001',
            method: 'razorpay',
            paymentChannel: 'upi',
            razorpayOrderId: 'order_test123',
            razorpayPaymentId: 'pay_test456',
            paidAt: new Date(),
          },
          customer: { name: 'Aarav Verma', email: 'customer@sevasetu.in', phone: '9822002201' },
          vendor: {
            name: 'Rajesh Negi',
            phone: '9811001101',
            vendorProfile: { businessName: 'Doon Rapid Plumbing' },
          },
          service: { title: 'Tap & Pipe Repair', category: 'Plumbing', duration: 60 },
        },
        mockRes
      );
    });

    const pdfBuffer = Buffer.concat(chunks);
    assert.ok(pdfBuffer.length > 1500, 'PDF should be substantial');
    assert.equal(pdfBuffer.subarray(0, 5).toString('ascii'), '%PDF-');
  });
});
