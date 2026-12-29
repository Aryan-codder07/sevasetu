// ============================================================
// Chat Routes (/api/chat/*)
// Load booking chat history (real-time sending happens via Socket.io)
// ============================================================

const express = require('express');
const { getBookingMessages } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/:bookingId', protect, getBookingMessages);

module.exports = router;
