const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SevaSetu API',
    version: '1.0.0',
    description:
      'REST API specification for SevaSetu — All India Real-Time Home Service Booking Platform (MERN Stack, Socket.io, Razorpay, Gmail SMTP, Cloudinary, OpenStreetMap/Google Maps).',
    contact: { name: 'SevaSetu Team', email: 'support@sevasetu.in' },
  },
  servers: [{ url: 'http://localhost:5000', description: 'Local Development Server' }],
  tags: [
    { name: 'System', description: 'Health check and platform metadata' },
    { name: 'Auth', description: 'Registration, JWT login, Gmail OTP login, and password reset (FR1–FR4)' },
    { name: 'Users', description: 'Profile updates & Vendor KYC submission (FR22)' },
    { name: 'Services', description: 'Service CRUD & All-India category/city search (FR5–FR7)' },
    { name: 'Bookings', description: 'Slot locking, 5-min window & status workflow (FR8–FR12)' },
    { name: 'Payments', description: 'Razorpay orders, verification, webhook, COD & PDF invoices (FR16–FR19)' },
    { name: 'Reviews', description: 'Completed-only ratings & reviews (FR20–FR21)' },
    { name: 'Chat', description: 'Booking chat history (FR14)' },
    { name: 'Notifications', description: 'Real-time notifications (FR15)' },
    { name: 'Coupons', description: 'Coupon discovery & validation (FR24)' },
    { name: 'Admin', description: 'Analytics, KYC queue, users, bookings & coupon CRUD (FR22–FR24)' },
    { name: 'WOW Features', description: 'AI Estimator, Emergency, AMC Plans, Proof Photos, Smart Match, Coins & Video Call' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter the 24h JWT token returned from /api/auth/login',
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'API health check',
        responses: { 200: { description: 'Server is running' } },
      },
    },
    '/api/meta': {
      get: {
        tags: ['System'],
        summary: 'All-India cities, categories, slots, commission & integration flags',
        responses: { 200: { description: 'Platform metadata' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register Customer or Vendor (Email + Phone required)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'phone', 'password'],
                properties: {
                  name: { type: 'string', example: 'Rohit Sharma' },
                  email: { type: 'string', example: 'rohit@example.com' },
                  phone: { type: 'string', example: '9876543210' },
                  password: { type: 'string', example: 'Secret@123' },
                  role: { type: 'string', enum: ['customer', 'vendor'], default: 'customer' },
                  locality: { type: 'string', example: 'Rajpur Road' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'User registered with 24h JWT' }, 409: { description: 'Duplicate email/phone' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email or phone & password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['password'],
                properties: {
                  identifier: { type: 'string', example: 'customer@sevasetu.in' },
                  password: { type: 'string', example: 'Customer@12345' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'JWT issued (24h expiry)' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/login-otp/send': {
      post: {
        tags: ['Auth'],
        summary: 'Send 6-digit passwordless login OTP to registered Gmail (Customer, Vendor & Admin)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier'],
                properties: {
                  identifier: { type: 'string', example: 'aaravsaini1407@gmail.com' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'OTP sent if account exists (10-min expiry, 30s cooldown)' },
          400: { description: 'Invalid email address' },
          429: { description: 'Cooldown active or rate-limited' },
        },
      },
    },
    '/api/auth/login-otp/verify': {
      post: {
        tags: ['Auth'],
        summary: 'Verify 6-digit Gmail OTP and issue 24h JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'otp'],
                properties: {
                  identifier: { type: 'string', example: 'aaravsaini1407@gmail.com' },
                  otp: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'JWT issued (24h expiry) and login alert email queued' },
          400: { description: 'Invalid or expired OTP' },
          429: { description: 'Too many invalid attempts' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user object' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Send 6-digit password reset OTP via Email',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['email'], properties: { email: { type: 'string' } } },
            },
          },
        },
        responses: { 200: { description: 'OTP sent if account exists' } },
      },
    },
    '/api/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Verify OTP and reset password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'otp', 'newPassword'],
                properties: {
                  email: { type: 'string' },
                  otp: { type: 'string', example: '123456' },
                  newPassword: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Password reset' }, 400: { description: 'Invalid/expired OTP' } },
      },
    },
    '/api/users/profile': {
      put: {
        tags: ['Users'],
        summary: 'Update user profile & optional avatar upload (Cloudinary)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Profile updated' } },
      },
    },
    '/api/users/kyc': {
      post: {
        tags: ['Users'],
        summary: 'Vendor submits KYC documents (multipart/form-data)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'KYC submitted for admin review' } },
      },
    },
    '/api/services': {
      get: {
        tags: ['Services'],
        summary: 'Search & filter services by category, locality, price, sort',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'locality', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['popular', 'rating', 'price_asc', 'price_desc', 'newest'] } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Paginated services list' } },
      },
      post: {
        tags: ['Services'],
        summary: 'Create service (KYC-approved vendor only)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Service created' }, 403: { description: 'Vendor KYC not approved' } },
      },
    },
    '/api/services/vendor/mine': {
      get: {
        tags: ['Services'],
        summary: 'List services owned by logged-in vendor',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Vendor services' } },
      },
    },
    '/api/services/{id}': {
      get: {
        tags: ['Services'],
        summary: 'Get service details & reviews',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Service details' }, 404: { description: 'Not found' } },
      },
      put: {
        tags: ['Services'],
        summary: 'Update service (owner vendor or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Service updated' } },
      },
      delete: {
        tags: ['Services'],
        summary: 'Delete service (owner vendor or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Service deleted' } },
      },
    },
    '/api/bookings/availability': {
      get: {
        tags: ['Bookings'],
        summary: 'Check real-time locked/available slots for vendor & date',
        parameters: [
          { name: 'vendorId', in: 'query', required: true, schema: { type: 'string' } },
          { name: 'date', in: 'query', required: true, schema: { type: 'string', example: '2026-12-25' } },
        ],
        responses: { 200: { description: 'Slot availability list' } },
      },
    },
    '/api/bookings': {
      post: {
        tags: ['Bookings'],
        summary: 'Create booking with atomic slot lock, coupon discount & 10% commission',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['serviceId', 'date', 'slot', 'address', 'locality', 'paymentMethod'],
                properties: {
                  serviceId: { type: 'string' },
                  date: { type: 'string', example: '2026-12-25' },
                  slot: { type: 'string', example: '10:00 AM - 11:00 AM' },
                  address: { type: 'string', example: '14, Jakhan Chowk' },
                  locality: { type: 'string', example: 'Rajpur Road' },
                  paymentMethod: { type: 'string', enum: ['razorpay', 'cod'] },
                  couponCode: { type: 'string', example: 'DOON50' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Booking created & slot locked' }, 409: { description: 'Slot already booked' } },
      },
    },
    '/api/bookings/my': {
      get: {
        tags: ['Bookings'],
        summary: 'Get bookings for current user (customer/vendor/admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Bookings array' } },
      },
    },
    '/api/bookings/vendor/earnings': {
      get: {
        tags: ['Bookings'],
        summary: 'Get vendor 90% payout & commission summary',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Earnings summary' } },
      },
    },
    '/api/bookings/{id}': {
      get: {
        tags: ['Bookings'],
        summary: 'Get booking detail & payment info',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Booking & payment' } },
      },
    },
    '/api/bookings/{id}/status': {
      put: {
        tags: ['Bookings'],
        summary: 'Update booking status or cancel (+ auto-refund if prepaid)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['Pending', 'Accepted', 'On-The-Way', 'In-Progress', 'Completed', 'Cancelled'],
                  },
                  reason: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Status updated' } },
      },
    },
    '/api/payment/create-order': {
      post: {
        tags: ['Payments'],
        summary: 'Create Razorpay order for booking',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Razorpay order details' } },
      },
    },
    '/api/payment/verify': {
      post: {
        tags: ['Payments'],
        summary: 'Verify Razorpay HMAC signature & issue invoice',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Payment verified' } },
      },
    },
    '/api/payment/failed': {
      post: {
        tags: ['Payments'],
        summary: 'Report payment failure & trigger auto-refund if captured',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Failure recorded / refund initiated' } },
      },
    },
    '/api/payment/webhook': {
      post: {
        tags: ['Payments'],
        summary: 'Razorpay signed server-to-server webhook (x-razorpay-signature)',
        responses: { 200: { description: 'Webhook processed idempotently' }, 400: { description: 'Invalid signature' } },
      },
    },
    '/api/payment/{bookingId}/invoice': {
      get: {
        tags: ['Payments'],
        summary: 'Download PDF invoice generated via PDFKit',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'bookingId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'application/pdf binary stream' } },
      },
    },
    '/api/payment/my': {
      get: {
        tags: ['Payments'],
        summary: 'List current user payments',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Payments list' } },
      },
    },
    '/api/reviews': {
      post: {
        tags: ['Reviews'],
        summary: 'Submit 1–5 star review for Completed booking',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Review created' }, 400: { description: 'Booking not completed' } },
      },
    },
    '/api/reviews/service/{serviceId}': {
      get: {
        tags: ['Reviews'],
        summary: 'Get reviews for a service',
        parameters: [{ name: 'serviceId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Reviews list' } },
      },
    },
    '/api/chat/{bookingId}': {
      get: {
        tags: ['Chat'],
        summary: 'Load booking chat history & mark incoming read',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'bookingId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Messages list' } },
      },
    },
    '/api/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'Get user notifications & unread count',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Notifications list' } },
      },
    },
    '/api/notifications/read-all': {
      put: {
        tags: ['Notifications'],
        summary: 'Mark all notifications read',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Marked all read' } },
      },
    },
    '/api/coupons/active': {
      get: {
        tags: ['Coupons'],
        summary: 'List active promotional coupons',
        responses: { 200: { description: 'Active coupons' } },
      },
    },
    '/api/coupons/validate': {
      post: {
        tags: ['Coupons'],
        summary: 'Validate coupon code against order amount',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Discount breakdown' } },
      },
    },
    '/api/admin/analytics': {
      get: {
        tags: ['Admin'],
        summary: 'Platform KPIs, monthly revenue trend & status/category charts',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Analytics payload' }, 403: { description: 'Admin only' } },
      },
    },
    '/api/admin/vendors/kyc': {
      get: {
        tags: ['Admin'],
        summary: 'List vendors & KYC status',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Vendors KYC queue' } },
      },
    },
    '/api/admin/vendors/{id}/kyc': {
      put: {
        tags: ['Admin'],
        summary: 'Approve or reject vendor KYC',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'KYC updated' } },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List/search all users',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Users list' } },
      },
    },
    '/api/admin/coupons': {
      get: {
        tags: ['Admin'],
        summary: 'List all coupons',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Coupons list' } },
      },
      post: {
        tags: ['Admin'],
        summary: 'Create coupon code (e.g. DOON50)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Coupon created' } },
      },
    },
    '/api/admin/bookings': {
      get: {
        tags: ['Admin'],
        summary: 'List all bookings across platform',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Bookings list' } },
      },
    },
    '/api/users/availability': {
      put: {
        tags: ['WOW Features'],
        summary: 'Vendor toggle Available & Emergency 30-Min status ON/OFF',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Availability updated' } },
      },
    },
    '/api/ai/estimate': {
      post: {
        tags: ['WOW Features'],
        summary: 'AI Repair Price Estimator via Gemini Vision (multipart/form-data: image, category, notes)',
        responses: { 201: { description: 'Price estimate in INR, time, urgency, parts & matched service' } },
      },
    },
    '/api/ai/history': {
      get: {
        tags: ['WOW Features'],
        summary: 'Get authenticated user AI estimate history',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'History array' } },
      },
    },
    '/api/bookings/match-vendor': {
      post: {
        tags: ['WOW Features'],
        summary: 'Smart Vendor Matching Score = (Rating*20) + (Jobs/100) - (DistanceKm*2) + (Available?10:0)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Top matched vendor with score explanation' } },
      },
    },
    '/api/bookings/emergency': {
      post: {
        tags: ['WOW Features'],
        summary: 'Create Urgent 30-Min emergency booking (1.5x price, Socket.io alerts top 3 vendors)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Emergency booking created' } },
      },
    },
    '/api/bookings/{id}/upload-proof': {
      post: {
        tags: ['WOW Features'],
        summary: 'Upload mandatory BEFORE / AFTER proof photos (beforeImage, afterImage)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Proof photos saved' } },
      },
    },
    '/api/plans': {
      get: {
        tags: ['WOW Features'],
        summary: 'List active monthly AMC plans (Basic ₹999, Premium ₹1999, Family ₹2999)',
        responses: { 200: { description: 'Plans array' } },
      },
    },
    '/api/plans/my': {
      get: {
        tags: ['WOW Features'],
        summary: 'Get logged-in user active AMC subscription & remaining credits',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Active plan & history' } },
      },
    },
    '/api/plans/subscribe': {
      post: {
        tags: ['WOW Features'],
        summary: 'Create Razorpay order or instant dev activation for AMC plan',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Order created or plan activated' } },
      },
    },
    '/api/plans/verify': {
      post: {
        tags: ['WOW Features'],
        summary: 'Verify Razorpay HMAC signature & activate AMC plan subscription',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Subscription activated' } },
      },
    },
    '/api/wallet': {
      get: {
        tags: ['WOW Features'],
        summary: 'Get Seva Coins balance, referral code & transaction history',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Wallet summary' } },
      },
    },
    '/api/wallet/redeem': {
      post: {
        tags: ['WOW Features'],
        summary: 'Preview max coin redemption (up to 20% of order total, 1 coin = ₹1)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Coin discount breakdown' } },
      },
    },
    '/api/referral/apply': {
      post: {
        tags: ['WOW Features'],
        summary: 'Apply referral code (+100 Seva Coins to both users)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Referral applied' } },
      },
    },
    '/api/video/create-room': {
      post: {
        tags: ['WOW Features'],
        summary: 'Generate unique 5-min free Jitsi Meet video consultation room',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: '{ roomId, roomUrl, durationSeconds: 300 }' } },
      },
    },
  },
};

module.exports = openApiSpec;
