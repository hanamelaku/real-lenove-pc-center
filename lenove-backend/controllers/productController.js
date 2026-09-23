const Product = require('../models/Product');
const User = require('../models/User');
const UserProduct = require('../models/UserProduct');
const Transaction = require('../models/Transaction');
const Commission = require('../models/Commission');
const config = require('../config/config');

exports.getProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isActive: true }).sort({ order: 1, price: 1 });
    res.json({ success: true, data: products });
  } catch (error) { next(error); }
};

exports.getMyProducts = async (req, res, next) => {
  try {
    const userProducts = await UserProduct.find({ user: req.user._id, status: 'active' }).populate('product');
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: {
        balance: user.balance,
        devices: userProducts,
        totalDaily: userProducts.reduce((sum, p) => sum + p.dailyIncome, 0)
      }
    });
  } catch (error) { next(error); }
};

exports.purchaseProduct = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) return res.status(404).json({ success: false, message: 'Product not found' });

    const user = await User.findById(req.user._id);
    if (user.balance < product.price) {
      return res.status(400).json({ success: false, message: 'Insufficient balance. Need ETB ' + (product.price - user.balance).toFixed(2) + ' more.' });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayPurchase = await UserProduct.findOne({ user: user._id, purchaseDate: { $gte: todayStart } });
    if (todayPurchase) return res.status(400).json({ success: false, message: 'Only one purchase per day' });

    const balanceBefore = user.balance;
    user.balance -= product.price;
    user.isActive = true;
    user.totalInvested += product.price;
    await user.save();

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
      nextEarningAt: nextEarning,
      expiryDate,
      purchaseDate: now
    });

    await Transaction.create({
      user: user._id,
      type: 'purchase',
      amount: -product.price,
      balanceBefore,
      balanceAfter: user.balance,
      status: 'completed',
      description: 'Purchased ' + product.name,
      metadata: { productId: product._id, userProductId: userProduct._id }
    });

    // Process commissions
    let currentUser = await User.findById(user._id);
    let level = 1;
    const rates = {
      1: config.business.referralRates.level1,
      2: config.business.referralRates.level2,
      3: config.business.referralRates.level3
    };

    while (currentUser && currentUser.referrer && level <= 3) {
      const referrer = await User.findById(currentUser.referrer);
      if (!referrer) break;

      const rate = rates[level] / 100;
      const commissionAmount = product.price * rate;
      const refBefore = referrer.balance;
      referrer.balance += commissionAmount;
      await referrer.save();

      await Commission.create({
        earner: referrer._id,
        fromUser: user._id,
        product: product._id,
        level,
        rate: rates[level],
        amount: commissionAmount,
        sourceAmount: product.price
      });

      await Transaction.create({
        user: referrer._id,
        type: 'commission',
        amount: commissionAmount,
        balanceBefore: refBefore,
        balanceAfter: referrer.balance,
        status: 'completed',
        description: 'Level ' + level + ' commission (' + rates[level] + '%)'
      });

      currentUser = referrer;
      level++;
    }

    res.json({
      success: true,
      message: 'Successfully purchased ' + product.name + '!',
      data: { balance: user.balance, product: userProduct }
    });
  } catch (error) { next(error); }
};