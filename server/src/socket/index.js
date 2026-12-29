// ============================================================
// Real-Time Socket.io Server (socket/index.js)
// Bina page refresh kiye 3 real-time kaam handle karta hai:
//   1. Instant notifications (bell icon)
//   2. Booking room in-app chat + typing indicator
//   3. Live vendor GPS coordinates broadcast (customer map pin)
// Har socket connection JWT token se verify hota hai!
// ============================================================

const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

let io = null;

const getIO = () => io;

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        const allowed = (process.env.CLIENT_URL || 'http://localhost:5173')
          .split(',')
          .map((s) => s.trim());
        if (!origin || allowed.includes(origin) || allowed.includes('*')) {
          return cb(null, true);
        }
        return cb(new Error('Not allowed by Socket.io CORS'));
      },
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // JWT auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication required for real-time connection'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('name email role isActive');
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive user'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      return next();
    } catch (err) {
      return next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);
    if (socket.user.role === 'admin') {
      socket.join('role:admin');
    }

    // Join a booking room for live tracking + in-app chat
    socket.on('join_booking', async ({ bookingId }, ack) => {
      try {
        if (!bookingId) return ack?.({ ok: false, message: 'bookingId required' });
        const booking = await Booking.findById(bookingId).select('customerId vendorId');
        if (!booking) return ack?.({ ok: false, message: 'Booking not found' });

        const isParticipant =
          booking.customerId.toString() === socket.user.id ||
          booking.vendorId.toString() === socket.user.id ||
          socket.user.role === 'admin';

        if (!isParticipant) {
          return ack?.({ ok: false, message: 'Not authorized for this booking room' });
        }

        socket.join(`booking:${bookingId}`);
        return ack?.({ ok: true });
      } catch (err) {
        return ack?.({ ok: false, message: err.message });
      }
    });

    socket.on('leave_booking', ({ bookingId }) => {
      if (bookingId) socket.leave(`booking:${bookingId}`);
    });

    // Real-time in-app chat (FR14)
    socket.on('send_message', async ({ bookingId, text }, ack) => {
      try {
        const cleanText = String(text || '').trim();
        if (!bookingId || !cleanText) {
          return ack?.({ ok: false, message: 'Message cannot be empty' });
        }
        const booking = await Booking.findById(bookingId).select(
          'customerId vendorId bookingNumber status'
        );
        if (!booking) return ack?.({ ok: false, message: 'Booking not found' });

        const isCustomer = booking.customerId.toString() === socket.user.id;
        const isVendor = booking.vendorId.toString() === socket.user.id;
        const isAdmin = socket.user.role === 'admin';

        if (!isCustomer && !isVendor && !isAdmin) {
          return ack?.({ ok: false, message: 'Not authorized' });
        }

        const msg = await Message.create({
          bookingId: booking._id,
          senderId: socket.user.id,
          senderRole: socket.user.role,
          senderName: socket.user.name,
          text: cleanText.slice(0, 1000),
        });

        io.to(`booking:${bookingId}`).emit('new_message', msg);

        // Notify the other participant
        const recipientId = isCustomer ? booking.vendorId : booking.customerId;
        if (recipientId && recipientId.toString() !== socket.user.id) {
          await emitNotification({
            userId: recipientId,
            title: `New message on ${booking.bookingNumber}`,
            message: `${socket.user.name}: ${cleanText.slice(0, 80)}`,
            type: 'chat',
            bookingId: booking._id,
          });
        }

        return ack?.({ ok: true, message: msg });
      } catch (err) {
        return ack?.({ ok: false, message: err.message });
      }
    });

    socket.on('typing', ({ bookingId, isTyping }) => {
      if (!bookingId) return;
      socket.to(`booking:${bookingId}`).emit('user_typing', {
        userId: socket.user.id,
        name: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    // Live Vendor GPS Location Tracking (FR13)
    socket.on('vendor_location_update', async ({ bookingId, lat, lng }, ack) => {
      try {
        if (socket.user.role !== 'vendor') {
          return ack?.({ ok: false, message: 'Only vendors can broadcast live location' });
        }
        const numLat = Number(lat);
        const numLng = Number(lng);
        if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
          return ack?.({ ok: false, message: 'Invalid coordinates' });
        }

        const booking = await Booking.findById(bookingId);
        if (!booking || booking.vendorId.toString() !== socket.user.id) {
          return ack?.({ ok: false, message: 'Booking not found or unauthorized' });
        }
        if (!['Accepted', 'On-The-Way', 'In-Progress'].includes(booking.status)) {
          return ack?.({
            ok: false,
            message: 'Live tracking is available only after booking is accepted.',
          });
        }

        const updatedAt = new Date();
        booking.vendorLocation = { lat: numLat, lng: numLng, updatedAt };
        await booking.save();

        await User.findByIdAndUpdate(socket.user.id, {
          'vendorProfile.liveLocation': { lat: numLat, lng: numLng, updatedAt },
        });

        io.to(`booking:${bookingId}`).emit('location_updated', {
          bookingId,
          lat: numLat,
          lng: numLng,
          updatedAt,
        });

        return ack?.({ ok: true });
      } catch (err) {
        return ack?.({ ok: false, message: err.message });
      }
    });
  });

  return io;
};

const emitNotification = async ({ userId, title, message, type = 'booking', bookingId = null }) => {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      bookingId,
    });
    if (io) {
      io.to(`user:${userId.toString()}`).emit('notification', notification);
    }
    return notification;
  } catch (err) {
    console.error('emitNotification error:', err.message);
    return null;
  }
};

const emitBookingStatus = (booking) => {
  if (!io || !booking) return;
  const payload = {
    bookingId: booking._id.toString(),
    bookingNumber: booking.bookingNumber,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    acceptDeadline: booking.acceptDeadline,
    cancellationReason: booking.cancellationReason,
    statusHistory: booking.statusHistory,
    updatedAt: booking.updatedAt,
  };
  io.to(`booking:${booking._id.toString()}`).emit('booking_status_updated', payload);
  io.to(`user:${booking.customerId.toString()}`).emit('booking_status_updated', payload);
  io.to(`user:${booking.vendorId.toString()}`).emit('booking_status_updated', payload);
  io.to('role:admin').emit('booking_status_updated', payload);
};

module.exports = {
  initSocket,
  getIO,
  emitNotification,
  emitBookingStatus,
};
