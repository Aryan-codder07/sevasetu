// ============================================================
// Video Consultation Routes (/api/video/*)
// Generate unique 5-min free Jitsi Meet call room link
// ============================================================

const express = require('express');
const { createVideoRoom } = require('../controllers/videoController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/create-room', protect, createVideoRoom);

module.exports = router;
