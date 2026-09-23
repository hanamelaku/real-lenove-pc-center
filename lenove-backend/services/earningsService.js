const UserProduct = require('../models/UserProduct');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

async function processEarnings() {
  const now = new Date();

  // Find ALL products whose next earning time has passed
  const dueProducts = await UserProduct.find({
    status: 'active',
    nextEarningAt: { $lte: now }
  });

  if (dueProducts.length === 0) return;

  console.log(`💰 Processing ${dueProducts.length} due product(s)...`);

  const userEarnings = {};

  for (const product of dueProducts) {
    // Check expiry
    if (product.expiryDate && now > product.expiryDate) {
      product.status = 'expired';
      await product.save();
      continue;
    }

    if (product.daysEarned >= product.validityDays) {
      product.status = 'expired';
      await product.save();
      continue;
    }

    const userId = product.user.toString();
    userEarnings[userId] = (userEarnings[userId] || 0) + product.dailyIncome;

    // Advance timer by exactly 24 hours from when it was supposed to fire
    // (not from `now` — this prevents timer drift)
    const nextEarning = new Date(product.nextEarningAt.getTime() + 24 * 60 * 60 * 1000);
    product.lastEarningAt = now;
    product.nextEarningAt = nextEarning;
    product.totalEarned += product.dailyIncome;
    product.daysEarned += 1;

    if (product.daysEarned >= product.validityDays) {
      product.status = 'expired';
    }

    await product.save();
  }

  // Credit earnings to each user
  for (const userId of Object.keys(userEarnings)) {
    const amount = userEarnings[userId];
    const user = await User.findById(userId);
    if (!user) continue;

    const balanceBefore = user.balance;
    user.balance += amount;
    user.totalEarned += amount;
    await user.save();

    await Transaction.create({
      user: userId,
      type: 'earning',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      status: 'completed',
      description: 'Daily earnings credited'
    });

    console.log(`💰 Credited ETB ${amount.toFixed(2)} to ${user.phone}`);
  }
}

module.exports = { processEarnings };