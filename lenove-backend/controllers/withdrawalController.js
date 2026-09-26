const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const UserProduct = require('../models/UserProduct');
const config = require('../config/config');

// ============================================================
// SUBMIT WITHDRAWAL
// POST /api/withdrawals
// ============================================================
exports.submitWithdrawal = async (req, res, next) => {
  try {
    const { amount } = req.body;

  // Check withdrawal time (10:00 AM - 18:00 PM)
// ============================================================
// WITHDRAWAL TIME CHECK (Ethiopian Time - EAT / UTC+3)
// Allowed: 4:00 AM – 12:00 PM Ethiopia time
// ============================================================
const now = new Date();
// Compute Ethiopian hour: add 3 hours to UTC
const utcHour = now.getUTCHours();
const utcMinutes = now.getUTCMinutes();
const ethiopiaHour = (utcHour + 3) % 24;
const ethiopiaTime = ethiopiaHour + utcMinutes / 60;

const startHour = config.business.withdrawalStartHour; // 4
const endHour = config.business.withdrawalEndHour;      // 12

if (ethiopiaTime < startHour || ethiopiaTime >= endHour) {
  return res.status(400).json({
    success: false,
    message: `Withdrawal is only allowed from 4:00 AM to 12:00 PM (Ethiopia time). Current Ethiopia time: ${ethiopiaHour}:${String(utcMinutes).padStart(2, '0')}`
  });
}

    // Minimum amount check
    if (amount < config.business.minWithdrawal) {
      return res.status(400).json({
        success: false,
        message: `Minimum withdrawal is ETB ${config.business.minWithdrawal}`
      });
    }

    const user = await User.findById(req.user._id);

    // Balance check
    if (user.balance < amount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. You have ETB ${user.balance.toFixed(2)}`
      });
    }

    // Bank account check
    if (!user.bankAccount || !user.bankAccount.accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please bind your bank account first'
      });
    }

    // Must have purchased a product first
    const productCount = await UserProduct.countDocuments({
      user: user._id,
      status: 'active'
    });

    if (productCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'You must purchase a product before you can withdraw'
      });
    }

    // Calculate fee (16%)
    const feePercent = config.business.withdrawalFeePercent / 100;
    const fee = amount * feePercent;
    const netAmount = amount - fee;

    // Deduct from balance
    const balanceBefore = user.balance;
    user.balance -= amount;
    user.totalWithdrawn += amount;
    await user.save();

    // Create withdrawal request
    const withdrawal = await Withdrawal.create({
      user: user._id,
      phone: user.phone,
      amount,
      fee,
      netAmount,
      bank: user.bankAccount,
      status: 'pending'
    });

    // Log transaction
    await Transaction.create({
      user: user._id,
      type: 'withdrawal',
      amount: -amount,
      balanceBefore,
      balanceAfter: user.balance,
      status: 'pending',
      description: `Withdrawal: ETB ${amount} (Fee: ETB ${fee.toFixed(2)}, Net: ETB ${netAmount.toFixed(2)})`,
      metadata: { withdrawalId: withdrawal._id }
    });

    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted. Waiting for approval.',
      data: withdrawal
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// GET MY WITHDRAWALS
// GET /api/withdrawals/my
// ============================================================
exports.getMyWithdrawals = async (req, res, next) => {
  try {
    const withdrawals = await Withdrawal.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: withdrawals
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// BIND BANK ACCOUNT
// POST /api/withdrawals/bind-bank
// ============================================================
exports.bindBankAccount = async (req, res, next) => {
  try {
    const { bank, accountName, accountNumber } = req.body;

    if (!bank || !accountName || !accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'All bank details are required'
      });
    }

    const user = await User.findById(req.user._id);
    user.bankAccount = {
      bank,
      accountName,
      accountNumber,
      boundAt: new Date()
    };
    await user.save();

    res.json({
      success: true,
      message: 'Bank account bound successfully',
      data: user.bankAccount
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
// GET BOUND BANK ACCOUNT
// GET /api/withdrawals/bank
// ============================================================
exports.getBoundBank = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user.bankAccount || null
    });
  } catch (error) {
    next(error);
  }
};