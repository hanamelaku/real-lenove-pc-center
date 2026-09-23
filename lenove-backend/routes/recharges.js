const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const {
  submitRecharge,
  getMyRecharges,
  getRecharge
} = require('../controllers/rechargeController');
const { protect } = require('../middleware/auth');
const config = require('../config/config');

// Configure multer for receipt uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.path);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

router.post('/', protect, upload.single('receipt'), submitRecharge);
router.get('/my', protect, getMyRecharges);
router.get('/:id', protect, getRecharge);

module.exports = router;