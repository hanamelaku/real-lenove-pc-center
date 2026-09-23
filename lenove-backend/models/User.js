const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  balance: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: false },
  isBlocked: { type: Boolean, default: false },
  referralCode: { type: String, unique: true, sparse: true },
  referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  invitedCode: { type: String, default: null },
  bankAccount: {
    bank: String,
    accountName: String,
    accountNumber: String,
    boundAt: Date
  },
  totalInvested: { type: Number, default: 0 },
  totalEarned: { type: Number, default: 0 },
  totalWithdrawn: { type: Number, default: 0 },
  lastLogin: Date
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.pre('save', function(next) {
  if (!this.referralCode) {
    this.referralCode = 'LEN' + this.phone.slice(-6) + Math.random().toString(36).substring(2, 5).toUpperCase();
  }
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getMaskedPhone = function() {
  return this.phone.slice(0, 3) + '****' + this.phone.slice(-4);
};

module.exports = mongoose.model('User', userSchema);