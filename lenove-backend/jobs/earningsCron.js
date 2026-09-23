const cron = require('node-cron');
const { processEarnings } = require('../services/earningsService');

function startEarningsCron() {
  // Run every 60 seconds — checks for products whose 24h timer has expired
  cron.schedule('* * * * *', async () => {
    try {
      await processEarnings();
    } catch (error) {
      console.error('❌ Earnings error:', error);
    }
  });

  console.log('✅ Earnings cron started (checks every 60 seconds)');
}

module.exports = { startEarningsCron };