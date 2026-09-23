const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  phone: String,
  amount: { type: Number, required: true, min: 250 },
  fee: { type: Number, required: true },
  netAmount: { type: Number, required: true },
  bank: {
    bank: String,
    accountName: String,
    accountNumber: String
  },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'processing', 'completed'], default: 'pending' },
  adminNote: String,
  reviewedAt: Date,
  transactionRef: String
}, { timestamps: true });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);