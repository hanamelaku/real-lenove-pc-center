const User = require('../models/User');
const Recharge = require('../models/Recharge');
const Withdrawal = require('../models/Withdrawal');
const Transaction = require('../models/Transaction');
const UserProduct = require('../models/UserProduct');
const GiftCode = require('../models/GiftCode');
const Product = require('../models/Product');
const Commission = require('../models/Commission');
const jwt = require('jsonwebtoken');
const config = require('../config/config');

// @desc    Admin login
// @route   POST /api/admin/login
// @access  Public
exports.adminLogin = async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    
    if (phone !== config.admin.phone || password !== config.admin.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials'
      });
    }
    
    const token = jwt.sign(
      { isAdmin: true, phone },
      config.jwtSecret,
      { expiresIn: '1d' }
    );
    
    res.json({
      success: true,
      data: { token }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/dashboard
// @access  Admin
exports.getDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      pendingRecharges,
      pendingWithdrawals,
      totalRecharged,
      totalWithdrawn
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isBlocked: true }),
      Recharge.countDocuments({ status: 'pending' }),
      Withdrawal.countDocuments({ status: 'pending' }),
      Transaction.aggregate([
        { $match: { type: 'recharge', status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { type: 'withdrawal', status: { $in: ['completed', 'approved'] } } },
        { $group: { _id: null, total: { $sum: { $abs: '$amount' } } } }
      ])
    ]);
    
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          blocked: blockedUsers
        },
        pending: {
          recharges: pendingRecharges,
          withdrawals: pendingWithdrawals
        },
        totals: {
          recharged: totalRecharged[0]?.total || 0,
          withdrawn: totalWithdrawn[0]?.total || 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
};


// exports.getUserDetail = async (req, res, next) => {
//   try {
//     const UserProduct = require('../models/UserProduct');
//     const user = await User.findById(req.params.id);
//     if (!user) return res.status(404).json({ success: false, message: 'User not found' });

//     const products = await UserProduct.find({ user: user._id }).sort({ purchaseDate: -1 });
//     const team = await User.find({ referrer: user._id }).select('phone isActive createdAt totalInvested');
//     const transactions = await Transaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(100);

//     res.json({
//       success: true,
//       data: {
//         user: {
//           _id: user._id, phone: user.phone, balance: user.balance,
//           isActive: user.isActive, isBlocked: user.isBlocked,
//           referralCode: user.referralCode, totalInvested: user.totalInvested,
//           createdAt: user.createdAt
//         },
//         products: products.map(p => ({
//           productName: p.productName, price: p.price,
//           dailyIncome: p.dailyIncome, totalIncome: p.totalIncome,
//           isGift: p.isGift, purchaseDate: p.purchaseDate
//         })),
//         team: team.map(t => ({
//           _id: t._id, phone: t.phone, isActive: t.isActive,
//           invested: t.totalInvested, createdAt: t.createdAt
//         })),
//         transactions: transactions.map(t => ({
//           type: t.type, amount: t.amount, status: t.status,
//           description: t.description, createdAt: t.createdAt
//         }))
//       }
//     });
//   } catch (error) { next(error); }
// };

exports.getRechargeById = async (req, res, next) => {
  try {
    const recharge = await Recharge.findById(req.params.id);
    if (!recharge) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: recharge });
  } catch (error) { next(error); }
};

// exports.giftToUser = async (req, res, next) => {
//   try {
//     const UserProduct = require('../models/UserProduct');
//     const { phone, type, productId, amount, reason } = req.body;
//     const user = await User.findOne({ phone });
//     if (!user) return res.status(404).json({ success: false, message: 'User not found' });

//     if (type === 'product') {
//       const product = await Product.findById(productId);
//       if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

//       const now = new Date();
//       const nextEarning = new Date(now); nextEarning.setHours(nextEarning.getHours() + 24);
//       const expiryDate = new Date(now); expiryDate.setDate(expiryDate.getDate() + product.validityDays);

//       await UserProduct.create({
//         user: user._id, product: product._id, productName: product.name,
//         price: product.price, dailyIncome: product.dailyIncome,
//         totalIncome: product.totalIncome, validityDays: product.validityDays,
//         isGift: true, nextEarningAt: nextEarning, expiryDate, purchaseDate: now
//       });

//       await Transaction.create({
//   user: user._id,
//   type: 'gift',
//   amount: product.price,
//   status: 'completed',
//   description: 'Gift: ' + product.name + ' (' + (reason || 'Admin Gift') + ')',
//   metadata: {
//     giftType: 'product',
//     productName: product.name,
//     productId: product._id,
//     reason: reason || 'Admin Gift'
//   }
// });

//       return res.json({ success: true, message: 'Gifted ' + product.name });
//     } else {
//       const before = user.balance;
//       user.balance += amount;
//       await user.save();

//       await Transaction.create({
//   user: user._id,
//   type: 'gift',
//   amount: cashAmount,
//   balanceBefore,
//   balanceAfter: user.balance,
//   status: 'completed',
//   description: reason || 'Admin cash gift',
//   metadata: {
//     giftType: 'cash',
//     reason: reason || 'Admin cash gift'
//   }
// });

//       return res.json({ success: true, message: 'Gifted ETB ' + amount });
//     }
//   } catch (error) { next(error); }
// };

// exports.getAllTransactions = async (req, res, next) => {
//   try {
//     const { type, limit = 1000 } = req.query;
//     const query = {};
//     if (type && type !== 'all') query.type = type;

//     const transactions = await Transaction.find(query)
//       .populate('user', 'phone balance')
//       .sort({ createdAt: -1 })
//       .limit(parseInt(limit));

//     const total = await Transaction.countDocuments(query);

//     res.json({
//       success: true,
//       data: {
//         transactions: transactions.map(t => ({
//           _id: t._id,
//           type: t.type,
//           amount: t.amount,
//           status: t.status,
//           description: t.description || '',
//           createdAt: t.createdAt,
//           phone: t.user ? t.user.phone : (t.phone || '-'),
//           balanceBefore: t.balanceBefore,
//           balanceAfter: t.balanceAfter
//         })),
//         total,
//         shown: transactions.length
//       }
//     });
//   } catch (error) { next(error); }
// };

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, search, status } = req.query;
    
    const query = {};
    if (search) {
      query.phone = { $regex: search, $options: 'i' };
    }
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;
    if (status === 'blocked') query.isBlocked = true;
    
    const skip = (page - 1) * limit;
    
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      data: {
        users,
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

// @desc    Get pending recharges
// @route   GET /api/admin/recharges/pending
// @access  Admin
exports.getPendingRecharges = async (req, res, next) => {
  try {
    const recharges = await Recharge.find({ status: 'pending' })
      .populate('user', 'phone balance')
      .sort({ createdAt: 1 });
    
    res.json({
      success: true,
      data: recharges
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve recharge
// @route   PUT /api/admin/recharges/:id/approve
// @access  Admin
exports.approveRecharge = async (req, res, next) => {
  try {
    const recharge = await Recharge.findById(req.params.id);
    
    if (!recharge) {
      return res.status(404).json({
        success: false,
        message: 'Recharge not found'
      });
    }
    
    if (recharge.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Recharge has already been processed'
      });
    }
    
    const user = await User.findById(recharge.user);
    const balanceBefore = user.balance;
    
    user.balance += recharge.amount;
    await user.save();
    
    recharge.status = 'approved';
    recharge.reviewedAt = new Date();
    recharge.adminNote = req.body.note || 'Approved';
    await recharge.save();
    
    // Update transaction
    await Transaction.findOneAndUpdate(
      { 
        user: recharge.user, 
        type: 'recharge', 
        status: 'pending',
        amount: recharge.amount 
      },
      {
        status: 'completed',
        balanceBefore,
        balanceAfter: user.balance,
        description: `Recharge approved: ETB ${recharge.amount}`
      }
    );
    
    res.json({
      success: true,
      message: `Recharge of ETB ${recharge.amount} approved`,
      data: recharge
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject recharge
// @route   PUT /api/admin/recharges/:id/reject
// @access  Admin
exports.rejectRecharge = async (req, res, next) => {
  try {
    const recharge = await Recharge.findById(req.params.id);
    
    if (!recharge) {
      return res.status(404).json({
        success: false,
        message: 'Recharge not found'
      });
    }
    
    recharge.status = 'rejected';
    recharge.reviewedAt = new Date();
    recharge.adminNote = req.body.note || 'Rejected';
    await recharge.save();
    
    await Transaction.findOneAndUpdate(
      { 
        user: recharge.user, 
        type: 'recharge', 
        status: 'pending',
        amount: recharge.amount 
      },
      {
        status: 'rejected',
        description: `Recharge rejected: ETB ${recharge.amount}`
      }
    );
    
    res.json({
      success: true,
      message: `Recharge of ETB ${recharge.amount} rejected`,
      data: recharge
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending withdrawals
// @route   GET /api/admin/withdrawals/pending
// @access  Admin
exports.getPendingWithdrawals = async (req, res, next) => {
  try {
    const withdrawals = await Withdrawal.find({ status: 'pending' })
      .populate('user', 'phone balance')
      .sort({ createdAt: 1 });
    
    res.json({
      success: true,
      data: withdrawals
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve withdrawal
// @route   PUT /api/admin/withdrawals/:id/approve
// @access  Admin
exports.approveWithdrawal = async (req, res, next) => {
  try {
    const withdrawal = await Withdrawal.findById(req.params.id);
    
    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }
    
    if (withdrawal.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Withdrawal has already been processed'
      });
    }
    
    withdrawal.status = 'approved';
    withdrawal.reviewedAt = new Date();
    withdrawal.adminNote = req.body.note || 'Approved';
    withdrawal.transactionRef = req.body.transactionRef || '';
    await withdrawal.save();
    
    await Transaction.findOneAndUpdate(
      { 
        user: withdrawal.user, 
        type: 'withdrawal', 
        status: 'pending',
        amount: -withdrawal.amount 
      },
      {
        status: 'completed',
        description: `Withdrawal approved: ETB ${withdrawal.amount} (Net: ETB ${withdrawal.netAmount})`
      }
    );
    
    res.json({
      success: true,
      message: `Withdrawal of ETB ${withdrawal.amount} approved`,
      data: withdrawal
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject withdrawal
// @route   PUT /api/admin/withdrawals/:id/reject
// @access  Admin
exports.rejectWithdrawal = async (req, res, next) => {
  try {
    const withdrawal = await Withdrawal.findById(req.params.id);
    
    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal not found'
      });
    }
    
    // Refund the balance
    const user = await User.findById(withdrawal.user);
    user.balance += withdrawal.amount;
    await user.save();
    
    withdrawal.status = 'rejected';
    withdrawal.reviewedAt = new Date();
    withdrawal.adminNote = req.body.note || 'Rejected';
    await withdrawal.save();
    
    await Transaction.findOneAndUpdate(
      { 
        user: withdrawal.user, 
        type: 'withdrawal', 
        status: 'pending',
        amount: -withdrawal.amount 
      },
      {
        status: 'rejected',
        description: `Withdrawal rejected: ETB ${withdrawal.amount} refunded`
      }
    );
    
    res.json({
      success: true,
      message: `Withdrawal of ETB ${withdrawal.amount} rejected. Balance refunded.`,
      data: withdrawal
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Block/Unblock user
// @route   PUT /api/admin/users/:id/block
// @access  Admin
exports.toggleBlockUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.isBlocked = !user.isBlocked;
    await user.save();
    
    res.json({
      success: true,
      message: user.isBlocked ? 'User blocked' : 'User unblocked',
      data: { isBlocked: user.isBlocked }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Gift product to user
// @route   POST /api/admin/users/:id/gift-product
// @access  Admin
exports.giftProduct = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const now = new Date();
    const nextEarning = new Date(now);
    nextEarning.setHours(nextEarning.getHours() + 24);
    
    const expiryDate = new Date(now);
    expiryDate.setDate(expiryDate.getDate() + product.validityDays);
    
    const userProduct = await UserProduct.create({
      user: user._id,
      product: product._id,
      productName: product.name,
      price: product.price,
      dailyIncome: product.dailyIncome,
      totalIncome: product.totalIncome,
      validityDays: product.validityDays,
      isGift: true,
      nextEarningAt: nextEarning,
      expiryDate,
      purchaseDate: now
    });
    
    await Transaction.create({
      user: user._id,
      type: 'gift',
      amount: product.price,
      status: 'completed',
      description: `Gift product: ${product.name}`,
      metadata: { productId: product._id, giftedBy: req.admin.phone }
    });
    
    res.json({
      success: true,
      message: `Gifted ${product.name} to user`,
      data: userProduct
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create gift code
// @route   POST /api/admin/gift-codes
// @access  Admin
exports.createGiftCode = async (req, res, next) => {
  try {
    const { code, amount, maxUses, expiresAt } = req.body;
    
    const giftCode = await GiftCode.create({
      code: code.toUpperCase(),
      amount,
      maxUses: maxUses || 1,
      expiresAt: expiresAt || null
    });
    
    res.status(201).json({
      success: true,
      data: giftCode
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all gift codes
// @route   GET /api/admin/gift-codes
// @access  Admin
exports.getGiftCodes = async (req, res, next) => {
  try {
    const giftCodes = await GiftCode.find().sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: giftCodes
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Adjust user balance
// @route   PUT /api/admin/users/:id/balance
// @access  Admin
exports.adjustBalance = async (req, res, next) => {
  try {
    const { amount, note } = req.body;
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const balanceBefore = user.balance;
    user.balance += amount;
    
    if (user.balance < 0) user.balance = 0;
    
    await user.save();
    
    await Transaction.create({
      user: user._id,
      type: amount > 0 ? 'bonus' : 'refund',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      status: 'completed',
      description: note || `Admin adjustment: ${amount > 0 ? '+' : ''}${amount}`,
      metadata: { adjustedBy: req.admin.phone }
    });
    
    res.json({
      success: true,
      message: `Balance adjusted: ${amount > 0 ? '+' : ''}${amount}`,
      data: { balance: user.balance }
    });
  } catch (error) {
    next(error);
  }
};

// exports.getAllProducts = async (req, res, next) => {
//   try {
//     const products = await Product.find().sort({ order: 1, price: 1 });
//     res.json({ success: true, data: products });
//   } catch (error) { next(error); }
// };

// ============================================================
// GET USER DETAIL (for investor detail page)
// ============================================================
exports.getUserDetail = async (req, res, next) => {
  try {
    const UserProduct = require('../models/UserProduct');
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const products = await UserProduct.find({ user: user._id }).sort({ purchaseDate: -1 });
    const team = await User.find({ referrer: user._id }).select('phone isActive createdAt totalInvested');
    const transactions = await Transaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(100);

    res.json({
      success: true,
      data: {
        user: {
          _id: user._id,
          phone: user.phone,
          balance: user.balance,
          isActive: user.isActive,
          isBlocked: user.isBlocked,
          referralCode: user.referralCode,
          totalInvested: user.totalInvested,
          createdAt: user.createdAt
        },
        products: products.map(p => ({
          productName: p.productName,
          price: p.price,
          dailyIncome: p.dailyIncome,
          totalIncome: p.totalIncome,
          isGift: p.isGift,
          purchaseDate: p.purchaseDate
        })),
        team: team.map(t => ({
          _id: t._id,
          phone: t.phone,
          isActive: t.isActive,
          invested: t.totalInvested,
          createdAt: t.createdAt
        })),
        transactions: transactions.map(t => ({
          type: t.type,
          amount: t.amount,
          status: t.status,
          description: t.description,
          createdAt: t.createdAt
        }))
      }
    });
  } catch (error) { next(error); }
};

// ============================================================
// GET ALL PRODUCTS (for admin panel)
// ============================================================
exports.getAllProducts = async (req, res, next) => {
  try {
    const UserProduct = require('../models/UserProduct');
    
    const products = await Product.find().sort({ order: 1, price: 1 });

    // Count investors per product
    const result = await Promise.all(products.map(async (p) => {
      // Total purchases (including gifts)
      const totalBuyers = await UserProduct.countDocuments({ 
        product: p._id, 
        status: 'active' 
      });

      // Non-gift (real purchases)
      const paidBuyers = await UserProduct.countDocuments({ 
        product: p._id, 
        status: 'active',
        isGift: false
      });

      // Gift count
      const giftCount = totalBuyers - paidBuyers;

      return {
        _id: p._id,
        name: p.name,
        price: p.price,
        dailyIncome: p.dailyIncome,
        totalIncome: p.totalIncome,
        validityDays: p.validityDays,
        isActive: p.isActive,
        order: p.order,
        imageUrl: p.imageUrl,
        investorCount: totalBuyers,
        paidBuyers: paidBuyers,
        giftCount: giftCount,
        createdAt: p.createdAt
      };
    }));

    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

// ============================================================
// GIFT TO USER (product or cash)
// ============================================================
exports.giftToUser = async (req, res, next) => {
  try {
    const UserProduct = require('../models/UserProduct');
    const { phone, type, productId, amount, reason } = req.body;

    const user = await User.findOne({ phone });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (type === 'product') {
      const product = await Product.findById(productId);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

      const now = new Date();
      const nextEarning = new Date(now);
      nextEarning.setHours(nextEarning.getHours() + 24);
      const expiryDate = new Date(now);
      expiryDate.setDate(expiryDate.getDate() + product.validityDays);

      await UserProduct.create({
        user: user._id,
        product: product._id,
        productName: product.name,
        price: product.price,
        dailyIncome: product.dailyIncome,
        totalIncome: product.totalIncome,
        validityDays: product.validityDays,
        isGift: true,
        nextEarningAt: nextEarning,
        expiryDate,
        purchaseDate: now
      });

      await Transaction.create({
        user: user._id,
        type: 'gift',
        amount: product.price,
        status: 'completed',
        description: 'Gift: ' + product.name + ' (' + (reason || 'Admin Gift') + ')'
      });

      return res.json({ success: true, message: 'Gifted ' + product.name });
    } else {
      // Cash gift
      const cashAmount = parseFloat(amount);
      if (!cashAmount || cashAmount <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid amount' });
      }

      const balanceBefore = user.balance;
      user.balance += cashAmount;
      await user.save();

      await Transaction.create({
        user: user._id,
        type: 'gift',
        amount: cashAmount,
        balanceBefore,
        balanceAfter: user.balance,
        status: 'completed',
        description: reason || 'Admin cash gift'
      });

      return res.json({ success: true, message: 'Gifted ETB ' + cashAmount });
    }
  } catch (error) { next(error); }
};

// ============================================================
// GET GIFT HISTORY
// ============================================================
exports.getGiftHistory = async (req, res, next) => {
  try {
    const { limit = 200 } = req.query;

    const gifts = await Transaction.find({ type: 'gift' })
      .populate('user', 'phone')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments({ type: 'gift' });

    res.json({
      success: true,
      data: {
        gifts: gifts.map(g => ({
          _id: g._id,
          phone: g.user ? g.user.phone : (g.phone || '-'),
          amount: g.amount,
          description: g.description || '',
          giftType: g.metadata && g.metadata.giftType ? g.metadata.giftType : (g.amount > 0 ? 'cash' : 'product'),
          productName: g.metadata && g.metadata.productName ? g.metadata.productName : '-',
          reason: g.metadata && g.metadata.reason ? g.metadata.reason : '',
          createdAt: g.createdAt
        })),
        total
      }
    });
  } catch (error) { next(error); }
};

// ============================================================
// GET ALL TRANSACTIONS
// ============================================================
exports.getAllTransactions = async (req, res, next) => {
  try {
    const { type, limit = 1000 } = req.query;
    const query = {};
    if (type && type !== 'all') query.type = type;

    const transactions = await Transaction.find(query)
      .populate('user', 'phone balance')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments(query);

    res.json({
      success: true,
      data: {
        transactions: transactions.map(t => ({
          _id: t._id,
          type: t.type,
          amount: t.amount,
          status: t.status,
          description: t.description || '',
          createdAt: t.createdAt,
          phone: t.user ? t.user.phone : (t.phone || '-'),
          balanceBefore: t.balanceBefore,
          balanceAfter: t.balanceAfter
        })),
        total,
        shown: transactions.length
      }
    });
  } catch (error) { next(error); }
};

// ============================================================
// DELETE USER (and all their data)
// ============================================================
exports.deleteUser = async (req, res, next) => {
  try {
    const UserProduct = require('../models/UserProduct');
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const phone = user.phone;

    // Delete all related data
    const [up, tx, rc, wd, cm] = await Promise.all([
      UserProduct.deleteMany({ user: user._id }),
      Transaction.deleteMany({ user: user._id }),
      Recharge.deleteMany({ user: user._id }),
      Withdrawal.deleteMany({ user: user._id }),
      Commission.deleteMany({ earner: user._id })
    ]);

    // Remove referrer pointers from anyone who had this user as their referrer
    await User.updateMany(
      { referrer: user._id },
      { $set: { referrer: null, invitedCode: 'LENOVE88' } }
    );

    // Delete the user
    await User.findByIdAndDelete(user._id);

    res.json({
      success: true,
      message: `User +251 ${phone} deleted`,
      data: {
        phone,
        products: up.deletedCount,
        transactions: tx.deletedCount,
        recharges: rc.deletedCount,
        withdrawals: wd.deletedCount,
        commissions: cm.deletedCount
      }
    });
  } catch (error) { next(error); }
};