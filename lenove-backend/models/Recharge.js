const mongoose = require('mongoose');

const rechargeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  phone: String,
  amount: { type: Number, required: true, min: 600 },
  paymentId: { type: String, required: true, unique: true },
  ftNumber: { type: String, required: true },
  receiptUrl: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  adminNote: String,
  reviewedAt: Date
}, { timestamps: true });

module.exports = mongoose.model('Recharge', rechargeSchema);