const express = require('express');
const router = express.Router();
const {
  submitWithdrawal,
  getMyWithdrawals,
  bindBankAccount
} = require('../controllers/withdrawalController');
const { protect } = require('../middleware/auth');
const { withdrawalValidation } = require('../middleware/validation');

router.post('/', protect, withdrawalValidation, submitWithdrawal);
router.get('/my', protect, getMyWithdrawals);
router.post('/bind-bank', protect, bindBankAccount);

module.exports = router;