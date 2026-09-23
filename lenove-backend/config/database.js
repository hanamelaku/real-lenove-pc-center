const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes
    await createIndexes();
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error.message}`);
    process.exit(1);
  }
};

async function createIndexes() {
  try {
    const User = require('../models/User');
    await User.collection.createIndex({ phone: 1 }, { unique: true });
    await User.collection.createIndex({ referralCode: 1 }, { unique: true, sparse: true });
    await User.collection.createIndex({ referrer: 1 });
    
    const Transaction = require('../models/Transaction');
    await Transaction.collection.createIndex({ user: 1, createdAt: -1 });
    await Transaction.collection.createIndex({ type: 1 });
    
    console.log('✅ Database indexes created');
  } catch (error) {
    console.error('Index creation error:', error.message);
  }
}

module.exports = connectDB;