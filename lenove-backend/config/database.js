const mongoose = require('mongoose');

// ============================================================
// CONNECT TO MONGODB
// ============================================================
const connectDB = async () => {
  try {
    // --------------------------------------------------------
    // CHECK ENVIRONMENT VARIABLE
    // --------------------------------------------------------
    if (!process.env.MONGODB_URI) {
      throw new Error(
        'MONGODB_URI is not defined in your .env file'
      );
    }

    console.log('🔄 Connecting to MongoDB Atlas...');

    // --------------------------------------------------------
    // CONNECT
    // --------------------------------------------------------
    const conn = await mongoose.connect(
      process.env.MONGODB_URI
    );

    console.log(
      `✅ MongoDB Connected: ${conn.connection.host}`
    );

    console.log(
      `📁 Database: ${conn.connection.name}`
    );

    // --------------------------------------------------------
    // CREATE INDEXES
    // --------------------------------------------------------
    await createIndexes();

    return conn;

  } catch (error) {
    console.error(
      '❌ MongoDB Error:',
      error.message
    );

    // Give useful hints for common Atlas errors
    if (
      error.message.includes(
        'Could not connect to any servers'
      )
    ) {
      console.error('');
      console.error(
        '⚠️ MongoDB Atlas connection failed.'
      );
      console.error(
        'Check MongoDB Atlas → Security → Network Access.'
      );
      console.error(
        'Make sure your server IP is allowed.'
      );
      console.error('');
    }

    if (
      error.message.toLowerCase().includes(
        'authentication failed'
      )
    ) {
      console.error('');
      console.error(
        '⚠️ MongoDB authentication failed.'
      );
      console.error(
        'Check your MongoDB username and password.'
      );
      console.error('');
    }

    if (
      error.message.toLowerCase().includes(
        'bad auth'
      )
    ) {
      console.error('');
      console.error(
        '⚠️ MongoDB authentication failed.'
      );
      console.error(
        'Check your MongoDB database user credentials.'
      );
      console.error('');
    }

    // IMPORTANT:
    // Don't call process.exit() here.
    // Let server.js handle startup failure.
    throw error;
  }
};

// ============================================================
// CREATE DATABASE INDEXES
// ============================================================
async function createIndexes() {
  console.log(
    '🔄 Creating database indexes...'
  );

  try {
    // --------------------------------------------------------
    // USER INDEXES
    // --------------------------------------------------------
    const User = require('../models/User');

    await User.collection.createIndex(
      {
        phone: 1
      },
      {
        unique: true
      }
    );

    await User.collection.createIndex(
      {
        referralCode: 1
      },
      {
        unique: true,
        sparse: true
      }
    );

    await User.collection.createIndex({
      referrer: 1
    });

    // --------------------------------------------------------
    // TRANSACTION INDEXES
    // --------------------------------------------------------
    const Transaction =
      require('../models/Transaction');

    await Transaction.collection.createIndex({
      user: 1,
      createdAt: -1
    });

    await Transaction.collection.createIndex({
      type: 1
    });

    console.log(
      '✅ Database indexes created'
    );

  } catch (error) {
    // Index errors should not necessarily prevent
    // the application from starting.
    console.error(
      '⚠️ Index creation error:',
      error.message
    );
  }
};

// ============================================================
// EXPORT
// ============================================================
module.exports = connectDB;