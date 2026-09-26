const Recharge = require('../models/Recharge');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const config = require('../config/config');
const fs = require('fs');
const path = require('path');

// @desc    Submit recharge request
// @route   POST /api/recharges
// @access  Private
exports.submitRecharge = async (req, res, next) => {
  try {
    const { amount, ftNumber, paymentId } = req.body;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Receipt image is required'
      });
    }
    
    if (amount < config.business.minDeposit) {
      return res.status(400).json({
        success: false,
        message: `Minimum recharge is ETB ${config.business.minDeposit}`
      });
    }
    
    // Check for duplicate payment ID
    const existingPayment = await Recharge.findOne({ paymentId });
    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'This payment ID has already been used'
      });
    }
    
const receiptUrl = req.file.path || req.file.secure_url || req.file.url;
    
    const recharge = await Recharge.create({
      user: req.user._id,
      phone: req.user.phone,
      amount,
      paymentId: paymentId || 'LN' + Date.now(),
      ftNumber,
      receiptUrl,
      status: 'pending'
    });
    
    // Create pending transaction
    await Transaction.create({
      user: req.user._id,
      type: 'recharge',
      amount,
      status: 'pending',
      description: `Recharge request: ETB ${amount} (Waiting for approval)`,
      metadata: { rechargeId: recharge._id, ftNumber }
    });
    
    res.status(201).json({
      success: true,
      message: 'Recharge request submitted. Waiting for admin approval.',
      data: recharge
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's recharge history
// @route   GET /api/recharges/my
// @access  Private
exports.getMyRecharges = async (req, res, next) => {
  try {
    const recharges = await Recharge.find({ user: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: recharges
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single recharge
// @route   GET /api/recharges/:id
// @access  Private
exports.getRecharge = async (req, res, next) => {
  try {
    const recharge = await Recharge.findOne({
      _id: req.params.id,
      user: req.user._id
    });
    
    if (!recharge) {
      return res.status(404).json({
        success: false,
        message: 'Recharge not found'
      });
    }
    
    res.json({
      success: true,
      data: recharge
    });
  } catch (error) {
    next(error);
  }
};