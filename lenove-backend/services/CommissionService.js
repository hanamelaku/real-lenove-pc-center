const User = require('../models/User');
const Commission = require('../models/Commission');
const Transaction = require('./models/Transaction');
const config = require('../config/config');

async function processCommissions(userId, amount, productId) {
  let currentUser = await User.findById(userId);
  let level = 1;
  const rates = {
    1: config.business.referralRates.level1,
    2: config.business.referralRates.level2,
    3: config.business.referralRates.level3
  };

  const results = [];

  while (currentUser && currentUser.referrer && level <= 3) {
    const referrer = await User.findById(currentUser.referrer);
    if (!referrer) break;

    const rate = rates[level] / 100;
    const commissionAmount = amount * rate;
    const balanceBefore = referrer.balance;
    referrer.balance += commissionAmount;
    await referrer.save();

    await Commission.create({
      earner: referrer._id,
      fromUser: userId,
      product: productId,
      level,
      rate: rates[level],
      amount: commissionAmount,
      sourceAmount: amount
    });

    await Transaction.create({
      user: referrer._id,
      type: 'commission',
      amount: commissionAmount,
      balanceBefore,
      balanceAfter: referrer.balance,
      status: 'completed',
      description: 'Level ' + level + ' commission (' + rates[level] + '%)'
    });

    results.push({ userId: referrer._id, level, rate: rates[level], amount: commissionAmount });
    currentUser = referrer;
    level++;
  }

  return results;
}

module.exports = { processCommissions };