const mongoose = require('mongoose');

const giftCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  amount: { type: Number, required: true, min: 1 },
  maxUses: { type: Number, default: 1 },
  usedBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    usedAt: { type: Date, default: Date.now }
  }],
  expiresAt: Date,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

giftCodeSchema.methods.isValid = function() {
  if (!this.isActive) return false;
  if (this.expiresAt && new Date() > this.expiresAt) return false;
  if (this.usedBy.length >= this.maxUses) return false;
  return true;
};

module.exports = mongoose.model('GiftCode', giftCodeSchema);