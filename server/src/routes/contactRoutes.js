// ============================================================
// Contact Routes (/api/contact/*)
// Public inquiry submit + Admin inbox / resolve toggle
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  submitContactMessage,
  getContactMessages,
  toggleContactStatus,
} = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('phone').optional({ checkFalsy: true }).trim().isLength({ min: 10, max: 15 }).withMessage('Enter a valid phone number.'),
    body('subject').trim().isLength({ min: 3, max: 140 }).withMessage('Subject is required.'),
    body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be at least 10 characters.'),
  ],
  validate,
  submitContactMessage
);

router.get('/', protect, authorize('admin'), getContactMessages);
router.put('/:id/status', protect, authorize('admin'), toggleContactStatus);

module.exports = router;
