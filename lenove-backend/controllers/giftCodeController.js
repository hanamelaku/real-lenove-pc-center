const GiftCode = require('../models/GiftCode');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

// @desc    Redeem gift code
// @route   POST /api/gift-codes/redeem
// @access  Private
exports.redeemCode = async (req, res, next) => {
  try {
    const { code } = req.body;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Gift code is required'
      });
    }
    
    const giftCode = await GiftCode.findOne({ 
      code: code.toUpperCase() 
    });
    
    if (!giftCode || !giftCode.isValid()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired gift code'
      });
    }
    
    // Check if user already used this code
    const alreadyUsed = giftCode.usedBy.some(
      u => u.user.toString() === req.user._id.toString()
    );
    
    if (alreadyUsed) {
      return res.status(400).json({
        success: false,
        message: 'You have already redeemed this gift code'
      });
    }
    
    const user = await User.findById(req.user._id);
    const balanceBefore = user.balance;
    
    user.balance += giftCode.amount;
    await user.save();
    
    giftCode.usedBy.push({ user: user._id });
    await giftCode.save();
    
    await Transaction.create({
      user: user._id,
      type: 'gift',
      amount: giftCode.amount,
      balanceBefore,
      balanceAfter: user.balance,
      status: 'completed',
      description: `Gift code redeemed: ${code}`,
      metadata: { giftCodeId: giftCode._id }
    });
    
    res.json({
      success: true,
      message: `Gift code redeemed! ETB ${giftCode.amount} added to your balance.`,
      data: {
        amount: giftCode.amount,
        newBalance: user.balance
      }
    });
  } catch (error) {
    next(error);
  }
};