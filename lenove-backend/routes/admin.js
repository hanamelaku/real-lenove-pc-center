const express = require('express');
const router = express.Router();
const {
  adminLogin,
  getDashboard,
  getUsers,
  getPendingRecharges,
  approveRecharge,
  rejectRecharge,
  getPendingWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  toggleBlockUser,
  giftProduct,
  createGiftCode,
  getGiftCodes,
  adjustBalance,
  getUserDetail,
  getAllProducts,
  getRechargeById,
  giftToUser,getGiftHistory,
  getAllTransactions,
  deleteUser
} = require('../controllers/adminController');
const { protectAdmin } = require('../middleware/admin');

// ============================================================
// PUBLIC ROUTES
// ============================================================
router.post('/login', adminLogin);

// ============================================================
// PROTECTED ROUTES (require admin token)
// ============================================================
router.use(protectAdmin);

router.delete('/users/:id', deleteUser);

// Dashboard
router.get('/dashboard', getDashboard);

// Users
router.get('/users', getUsers);
router.get('/users/:id/detail', getUserDetail);
router.put('/users/:id/block', toggleBlockUser);
router.put('/users/:id/balance', adjustBalance);
router.post('/users/:id/gift-product', giftProduct);

// Products
router.get('/products', getAllProducts);

// Gift to user
router.post('/gift', giftToUser);
router.get('/gift-history', getGiftHistory);   // ← add this
// Recharges
router.get('/recharges/pending', getPendingRecharges);
router.get('/recharges/:id', getRechargeById);
router.put('/recharges/:id/approve', approveRecharge);
router.put('/recharges/:id/reject', rejectRecharge);
router.get('/transactions', getAllTransactions);   // ← ADD THIS


// Withdrawals
router.get('/withdrawals/pending', getPendingWithdrawals);
router.put('/withdrawals/:id/approve', approveWithdrawal);
router.put('/withdrawals/:id/reject', rejectWithdrawal);

// Gift codes
router.post('/gift-codes', createGiftCode);
router.get('/gift-codes', getGiftCodes);

module.exports = router;