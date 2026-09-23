const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  price: { type: Number, required: true, min: 0 },
  dailyIncome: { type: Number, required: true, min: 0 },
  totalIncome: { type: Number, required: true, min: 0 },
  validityDays: { type: Number, required: true, default: 100 },
  imageUrl: { type: String, default: '' },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);