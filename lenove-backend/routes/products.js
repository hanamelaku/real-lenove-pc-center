const express = require('express');
const router = express.Router();
const {
  getProducts,
  getMyProducts,
  purchaseProduct
} = require('../controllers/productController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getProducts);
router.get('/my-products', protect, getMyProducts);
router.post('/purchase', protect, purchaseProduct);

module.exports = router;