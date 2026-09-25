require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const connectDB = require('./config/database');
const config = require('./config/config');
const errorHandler = require('./middleware/errorHandler');
const { startEarningsCron } = require('./jobs/earningsCron');

// ============================================================
// IMPORT ROUTES
// ============================================================
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const rechargeRoutes = require('./routes/recharges');
const withdrawalRoutes = require('./routes/withdrawals');
const teamRoutes = require('./routes/team');
const giftCodeRoutes = require('./routes/giftCodes');
const transactionRoutes = require('./routes/transactions');
const adminRoutes = require('./routes/admin');

// ============================================================
// APP
// ============================================================
const app = express();

// ============================================================
// TRUST PROXY (Required on Render / Vercel / Heroku)
// Fixes express-rate-limit X-Forwarded-For warnings
// ============================================================
app.set('trust proxy', 1);

// ============================================================
// PATHS
// ============================================================
const FRONTEND_PATH = path.join(__dirname, '..', 'lenove-frontend');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(config.upload.path)) {
  fs.mkdirSync(config.upload.path, { recursive: true });
}

// ============================================================
// SECURITY MIDDLEWARE
// ============================================================
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);

// ============================================================
// CORS CONFIGURATION (FIXED)
// ============================================================
// Set these in your Render Environment Variables:
//
//   CORS_ORIGIN=https://real-lenove-pc-center.vercel.app,https://real-lenove-pc-center-3if5pc5o2-gw22.vercel.app
//
// Optional (recommended for Vercel preview deployments):
//   CORS_ALLOW_VERCEL=true
// ============================================================

const corsOrigin = (process.env.CORS_ORIGIN || '*').trim();
const allowVercel = process.env.CORS_ALLOW_VERCEL === 'true';

console.log('🔒 CORS allowed origins:', corsOrigin);
console.log('🔒 Allow Vercel previews:', allowVercel);

const allowedOrigins = corsOrigin
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no Origin (Postman, mobile apps, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    // Allow everything if CORS_ORIGIN=*
    if (corsOrigin === '*') {
      return callback(null, true);
    }

    // Exact match
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow any Vercel preview/deployment URL for this project
    if (
      allowVercel &&
      /^https:\/\/real-lenove-pc-center[a-z0-9-]*\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }

    // Allow localhost in development
    if (
      /^https?:\/\/localhost(:\d+)?$/i.test(origin) ||
      /^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(origin)
    ) {
      return callback(null, true);
    }

    console.error('❌ CORS rejected origin:', origin);
    console.error('✅ Allowed origins:', allowedOrigins);

    return callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin'
  ],
  exposedHeaders: ['Content-Length', 'X-Request-Id'],
  optionsSuccessStatus: 200 // Some browsers (IE11) choke on 204
};

// Apply CORS to ALL routes, including preflight
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// ============================================================
// COMPRESSION
// ============================================================
app.use(compression());

// Morgan logging only in development
if (config.env === 'development') {
  app.use(morgan('dev'));
}

// ============================================================
// RATE LIMITING
// ============================================================
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: {
    success: false,
    message: 'Too many requests'
  },
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: {
    success: false,
    message: 'Too many login attempts'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ============================================================
// BODY PARSING
// ============================================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================================
// STATIC FILES
// ============================================================
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(
  express.static(FRONTEND_PATH, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader(
          'Cache-Control',
          'no-store, no-cache, must-revalidate'
        );
      }
    }
  })
);

// ============================================================
// API ROUTES
// ============================================================
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/recharges', rechargeRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/gift-codes', giftCodeRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/admin', adminRoutes);

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'LENOVE PC CENTER API is running',
    timestamp: new Date().toISOString(),
    environment: config.env,
    database: 'connected'
  });
});

// ============================================================
// FRONTEND ROUTES
// ============================================================
app.get('/', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});

// ============================================================
// ADMIN ROUTES
// ============================================================
app.get('/admin', (req, res) => {
  res.redirect('/admin/');
});

app.get('/admin/', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'admin', 'index.html'));
});

// ============================================================
// 404 HANDLER
// ============================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ============================================================
// ERROR HANDLER (must be last)
// ============================================================
app.use(errorHandler);

// ============================================================
// START SERVER
// ============================================================
const PORT = config.port || process.env.PORT || 5001;

async function startServer() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await connectDB();
    console.log('✅ MongoDB connection established');

    const server = app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════╗
║       🚀 LENOVE PC CENTER API                ║
║   ─────────────────────────────────────────  ║
║   Port: ${PORT}
║   Env:  ${config.env}
║   Time: ${new Date().toISOString()}
╚══════════════════════════════════════════════╝
      `);
    });

    try {
      startEarningsCron();
      console.log('✅ Earnings cron started successfully');
      console.log('⏱️ Earnings cron checks every 60 seconds');
    } catch (cronError) {
      console.error('❌ Failed to start earnings cron:', cronError.message);
      server.close(() => process.exit(1));
      return;
    }

    server.on('error', (error) => {
      console.error('❌ Server error:', error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    console.error('💡 Check your MongoDB Atlas Network Access and MONGODB_URI.');
    process.exit(1);
  }
}

startServer();

// ============================================================
// GLOBAL ERROR HANDLING
// ============================================================
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err.message);
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err.message);
  process.exit(1);
});

// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================
const shutdown = async (signal) => {
  console.log(`\n🛑 ${signal} received. Shutting down...`);
  try {
    const mongoose = require('mongoose');
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Shutdown error:', error.message);
    process.exit(1);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ============================================================
// EXPORT APP
// ============================================================
module.exports = app;