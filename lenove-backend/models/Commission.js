const mongoose = require('mongoose');

const commissionSchema = new mongoose.Schema({
  earner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  level: { type: Number, required: true, min: 1, max: 3 },
  rate: { type: Number, required: true },
  amount: { type: Number, required: true },
  sourceAmount: { type: Number, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Commission', commissionSchema);