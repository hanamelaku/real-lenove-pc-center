const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const {
  submitRecharge,
  getMyRecharges,
  getRecharge
} = require('../controllers/rechargeController');
const { protect } = require('../middleware/auth');
const config = require('../config/config');

// ============================================================
// CLOUDINARY CONFIGURATION
// ============================================================
cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret
});

// ============================================================
// CLOUDINARY STORAGE
// ============================================================
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'lenove-receipts',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }]
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize }
});

// ============================================================
// ROUTES
// ============================================================
router.post('/', protect, upload.single('receipt'), submitRecharge);
router.get('/my', protect, getMyRecharges);
router.get('/:id', protect, getRecharge);

module.exports = router;