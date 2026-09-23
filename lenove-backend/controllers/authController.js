const User = require('../models/User');
const Transaction = require('../models/Transaction');
const config = require('../config/config');
const { generateToken } = require('../middleware/auth');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { phone, password, inviteCode } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'This phone number is already registered'
      });
    }
    
    // Find referrer
    let referrer = null;
    if (inviteCode && inviteCode !== 'LENOVE88') {
      referrer = await User.findOne({ referralCode: inviteCode.toUpperCase() });
    }
    
    // Create user with registration bonus
    const user = await User.create({
      phone,
      password,
      balance: config.business.registrationBonus,
      referrer: referrer ? referrer._id : null,
      invitedCode: inviteCode || 'LENOVE88',
      bonusClaimed: true
    });
    
    // Record bonus transaction
    await Transaction.create({
      user: user._id,
      type: 'bonus',
      amount: config.business.registrationBonus,
      balanceBefore: 0,
      balanceAfter: config.business.registrationBonus,
      status: 'completed',
      description: 'Welcome bonus on registration'
    });
    
    const token = generateToken(user._id);
    
    res.status(201).json({
      success: true,
      message: `Registration successful! ${config.business.registrationBonus} ETB bonus added.`,
      data: {
        token,
        user: {
          id: user._id,
          phone: user.phone,
          balance: user.balance,
          referralCode: user.referralCode
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    
    const user = await User.findOne({ phone }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found. Please register first.'
      });
    }
    
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked. Contact support.'
      });
    }
    
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password'
      });
    }
    
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    
    const token = generateToken(user._id);
    
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          phone: user.phone,
          balance: user.balance,
          isActive: user.isActive,
          referralCode: user.referralCode
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};