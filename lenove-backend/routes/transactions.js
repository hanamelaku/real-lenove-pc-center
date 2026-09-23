const express = require('express');
const router = express.Router();
const {
  getTransactions,
  getAccountSummary
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getTransactions);
router.get('/summary', protect, getAccountSummary);

module.exports = router;