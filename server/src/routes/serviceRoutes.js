// ============================================================
// Service Routes (/api/services/*)
// Public search/filter + KYC-approved vendor CRUD
// ============================================================

const express = require('express');
const { body } = require('express-validator');
const {
  getServices,
  getMyVendorServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { protect, authorize, requireApprovedVendor } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { SERVICE_CATEGORIES } = require('../config/constants');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', getServices);
router.get('/vendor/mine', protect, authorize('vendor'), getMyVendorServices);
router.get('/:id', getServiceById);

router.post(
  '/',
  protect,
  requireApprovedVendor,
  uploadImage.single('image'),
  [
    body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3-100 characters.'),
    body('category').isIn(SERVICE_CATEGORIES).withMessage('Invalid service category.'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 1200 })
      .withMessage('Description must be at least 10 characters.'),
    body('price').isFloat({ min: 50 }).withMessage('Price must be at least ₹50.'),
    body('duration').optional().isInt({ min: 15, max: 720 }).withMessage('Duration must be 15-720 minutes.'),
  ],
  validate,
  createService
);

router.put(
  '/:id',
  protect,
  authorize('vendor', 'admin'),
  uploadImage.single('image'),
  updateService
);

router.delete('/:id', protect, authorize('vendor', 'admin'), deleteService);

module.exports = router;
