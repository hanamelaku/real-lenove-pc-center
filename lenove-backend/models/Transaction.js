const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['recharge', 'purchase', 'withdrawal', 'commission', 'bonus', 'gift', 'earning', 'refund'],
    required: true
  },
  amount: { type: Number, required: true },
  balanceBefore: Number,
  balanceAfter: Number,
  status: { type: String, enum: ['pending', 'completed', 'rejected', 'cancelled'], default: 'completed' },
  description: { type: String, default: '' },
  reference: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);