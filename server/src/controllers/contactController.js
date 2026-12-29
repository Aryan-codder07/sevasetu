// ============================================================
// Contact Support Controller (controllers/contactController.js)
// Contact page inquiry save karta hai aur Admin ko open/resolved
// status manage karne deta hai.
// ============================================================

const ContactMessage = require('../models/ContactMessage');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/contact (Public)
const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  const entry = await ContactMessage.create({
    name,
    email,
    phone: phone || '',
    subject,
    message,
  });

  res.status(201).json({
    success: true,
    message: 'Thanks for reaching out! Our SevaSetu India support team will reply within 24 hours.',
    ticketId: entry._id,
  });
});

// GET /api/contact (Admin only — view submitted inquiries)
const getContactMessages = asyncHandler(async (_req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, messages });
});

// PUT /api/contact/:id/status (Admin only — toggle open / resolved)
const toggleContactStatus = asyncHandler(async (req, res) => {
  const entry = await ContactMessage.findById(req.params.id);
  if (!entry) {
    return res.status(404).json({ success: false, message: 'Inquiry not found.' });
  }
  entry.status = entry.status === 'resolved' ? 'open' : 'resolved';
  await entry.save();
  return res.json({
    success: true,
    message: `Inquiry marked as ${entry.status}.`,
    inquiry: entry,
  });
});

module.exports = {
  submitContactMessage,
  getContactMessages,
  toggleContactStatus,
};
