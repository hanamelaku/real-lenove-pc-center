const Transaction = require('../models/Transaction');

// @desc    Get user transactions
// @route   GET /api/transactions
// @access  Private
exports.getTransactions = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    
    const query = { user: req.user._id };
    if (type) query.type = type;
    if (status) query.status = status;
    
    const skip = (page - 1) * limit;
    
    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Transaction.countDocuments(query);
    
    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get account summary
// @route   GET /api/transactions/summary
// @access  Private
exports.getAccountSummary = async (req, res, next) => {
  try {
    const UserProduct = require('../models/UserProduct');
    
    const user = req.user;
    
    const products = await UserProduct.countDocuments({
      user: user._id,
      status: 'active'
    });
    
    const transactions = await Transaction.find({ user: user._id });
    
    const totalRecharged = transactions
      .filter(t => t.type === 'recharge' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalWithdrawn = transactions
      .filter(t => t.type === 'withdrawal' && (t.status === 'completed' || t.status === 'approved'))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    const totalEarnings = transactions
      .filter(t => t.type === 'earning' || t.type === 'commission' || t.type === 'bonus' || t.type === 'gift')
      .reduce((sum, t) => sum + t.amount, 0);
    
    res.json({
      success: true,
      data: {
        balance: user.balance,
        isActive: user.isActive,
        productsOwned: products,
        totalRecharged,
        totalWithdrawn,
        totalEarnings,
        referralCode: user.referralCode
      }
    });
  } catch (error) {
    next(error);
  }
};