const express = require('express');
const router = express.Router();
const { redeemCode } = require('../controllers/giftCodeController');
const { protect } = require('../middleware/auth');

router.post('/redeem', protect, redeemCode);

module.exports = router;