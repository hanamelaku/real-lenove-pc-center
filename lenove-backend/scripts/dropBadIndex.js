require('dotenv').config();
const mongoose = require('mongoose');

async function dropBadIndexes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const transactions = db.collection('transactions');
    const users = db.collection('users');

    // List existing indexes
    console.log('\n=== Existing indexes ===');
    console.log('transactions:', await transactions.indexes());
    console.log('users:', await users.indexes());

    // Drop the bad reference index on transactions
    try {
      await transactions.dropIndex('reference_1');
      console.log('\n✅ Dropped reference_1 index from transactions');
    } catch (e) {
      console.log('\nℹ️  reference_1 index not found (already dropped or never existed)');
    }

    console.log('\n=== Indexes after cleanup ===');
    console.log('transactions:', await transactions.indexes());

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

dropBadIndexes();