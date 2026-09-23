const mongoose = require('mongoose');

const userProductSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: String,
  price: Number,
  dailyIncome: Number,
  totalIncome: Number,
  validityDays: Number,
  isGift: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
  lastEarningAt: { type: Date, default: null },
  nextEarningAt: { type: Date, required: true },
  totalEarned: { type: Number, default: 0 },
  daysEarned: { type: Number, default: 0 },
  purchaseDate: { type: Date, default: Date.now },
  expiryDate: Date
}, { timestamps: true });

module.exports = mongoose.model('UserProduct', userProductSchema);