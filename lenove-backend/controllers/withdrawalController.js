const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const UserProduct = require('../models/UserProduct');
const config = require('../config/config');

// @desc    Submit withdrawal request
// @route   POST /api/withdrawals
// @access  Private
exports.submitWithdrawal = async (req, res, next) => {
  try {
    const { amount } = req.body;
    
    // Check withdrawal time
    const now = new Date();
    const currentHour = now.getHours();
    const startHour = config.business.withdrawalStartHour;
    const endHour = config.business.withdrawalEndHour;
    
    if (currentHour < startHour || currentHour >= endHour) {
      return res.status(400).json({
        success: false,
        message: `Withdrawal is only allowed between ${startHour}:00 AM and ${endHour}:00 PM`
      });
    }
    
    if (amount < config.business.minWithdrawal) {
      return res.status(400).json({
        success: false,
        message: `Minimum withdrawal is ETB ${config.business.minWithdrawal}`
      });
    }
    
    const user = await User.findById(req.user._id);
    
    if (user.balance < amount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. You have ETB ${user.balance.toFixed(2)}`
      });
    }
    
    if (!user.bankAccount || !user.bankAccount.accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please bind your bank account first'
      });
    }
    
    // Check if user has purchased a product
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
    
    const feePercent = config.business.withdrawalFeePercent / 100;
    const fee = amount * feePercent;
    const netAmount = amount - fee;
    
    const balanceBefore = user.balance;
    user.balance -= amount;
    user.totalWithdrawn += amount;
    await user.save();
    
    const withdrawal = await Withdrawal.create({
      user: user._id,
      phone: user.phone,
      amount,
      fee,
      netAmount,
      bank: user.bankAccount,
      status: 'pending'
    });
    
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

// @desc    Get user's withdrawal history
// @route   GET /api/withdrawals/my
// @access  Private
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

// @desc    Bind bank account
// @route   POST /api/withdrawals/bind-bank
// @access  Private
exports.bindBankAccount = async (req, res, next) => {
  try {
    const { bank, accountName, accountNumber } = req.body;
    
    if (!bank || !accountName || !accountNumber) {
      return res.status(400).json({
        success: false,
        message: 'All bank details are required'
      });
    }

    exports.getBoundBank = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user.bankAccount || null
    });
  } catch (error) { next(error); }
};
    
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