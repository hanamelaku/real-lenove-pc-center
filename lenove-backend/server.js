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
// PATHS
// ============================================================
const FRONTEND_PATH = path.join(__dirname, '..', 'lenove-frontend');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(config.upload.path)) {
  fs.mkdirSync(config.upload.path, { recursive: true });
}

// ============================================================
// SECURITY & MIDDLEWARE
// ============================================================
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    },
    contentSecurityPolicy: false
  })
);

// ============================================================
// CORS
// ============================================================
// Use CORS_ORIGIN from .env.
//
// Development:
// CORS_ORIGIN=*
//
// Production:
// CORS_ORIGIN=https://yourdomain.com,https://yourdomain.onrender.com
// ============================================================

const corsOrigin = process.env.CORS_ORIGIN || '*';

console.log('CORS allowed origins:', corsOrigin);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header
      // (mobile apps, Postman, server-to-server requests, etc.)
      if (!origin) {
        return callback(null, true);
      }

      // Allow everything in development
      if (corsOrigin === '*') {
        return callback(null, true);
      }

      const allowedOrigins = corsOrigin
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

     if (allowedOrigins.includes(origin)) {
  return callback(null, true);
}

console.error('❌ CORS rejected origin:', origin);
console.error('✅ Allowed origins:', allowedOrigins);

return callback(
  new Error('Not allowed by CORS')
);
    },
    credentials: false
  })
);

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

app.use(
  '/api/auth/login',
  authLimiter
);

app.use(
  '/api/auth/register',
  authLimiter
);

// ============================================================
// BODY PARSING
// ============================================================
app.use(
  express.json({
    limit: '10mb'
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '10mb'
  })
);

// ============================================================
// STATIC FILES
// ============================================================

// Uploaded files
app.use(
  '/uploads',
  express.static(
    path.join(__dirname, 'uploads')
  )
);

// Frontend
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
  res.sendFile(
    path.join(
      FRONTEND_PATH,
      'index.html'
    )
  );
});

app.get('/login', (req, res) => {
  res.sendFile(
    path.join(
      FRONTEND_PATH,
      'index.html'
    )
  );
});

app.get('/register', (req, res) => {
  res.sendFile(
    path.join(
      FRONTEND_PATH,
      'index.html'
    )
  );
});

// ============================================================
// ADMIN ROUTES
// ============================================================

app.get('/admin', (req, res) => {
  res.redirect('/admin/');
});

app.get('/admin/', (req, res) => {
  res.sendFile(
    path.join(
      FRONTEND_PATH,
      'admin',
      'index.html'
    )
  );
});

// ============================================================
// 404 HANDLER
// MUST BE AFTER ALL ROUTES
// ============================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ============================================================
// ERROR HANDLER
// MUST BE LAST
// ============================================================
app.use(errorHandler);

// ============================================================
// START SERVER
// ============================================================

const PORT = config.port || process.env.PORT || 5001;

async function startServer() {
  try {
    // --------------------------------------------------------
    // 1. CONNECT TO MONGODB FIRST
    // --------------------------------------------------------
    console.log('🔄 Connecting to MongoDB...');

    await connectDB();

    console.log('✅ MongoDB connection established');

    // --------------------------------------------------------
    // 2. START EXPRESS SERVER
    // --------------------------------------------------------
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

    // --------------------------------------------------------
    // 3. START EARNINGS CRON AFTER DATABASE + SERVER
    // --------------------------------------------------------
    try {
      startEarningsCron();

      console.log(
        '✅ Earnings cron started successfully'
      );
      console.log(
        '⏱️ Earnings cron checks every 60 seconds'
      );
    } catch (cronError) {
      console.error(
        '❌ Failed to start earnings cron:',
        cronError.message
      );

      // Close server if cron is required for the application
      server.close(() => {
        process.exit(1);
      });

      return;
    }

    // --------------------------------------------------------
    // SERVER ERROR
    // --------------------------------------------------------
    server.on('error', (error) => {
      console.error(
        '❌ Server error:',
        error.message
      );

      process.exit(1);
    });
  } catch (error) {
    // --------------------------------------------------------
    // DATABASE / STARTUP ERROR
    // --------------------------------------------------------
    console.error(
      '❌ Server startup failed:',
      error.message
    );

    console.error(
      '💡 Check your MongoDB Atlas Network Access and MONGODB_URI.'
    );

    process.exit(1);
  }
}

// Start application
startServer();

// ============================================================
// GLOBAL ERROR HANDLING
// ============================================================

process.on(
  'unhandledRejection',
  (err) => {
    console.error(
      '❌ Unhandled Rejection:',
      err.message
    );
  }
);

process.on(
  'uncaughtException',
  (err) => {
    console.error(
      '❌ Uncaught Exception:',
      err.message
    );

    process.exit(1);
  }
);

// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================

const shutdown = async (signal) => {
  console.log(
    `\n🛑 ${signal} received. Shutting down...`
  );

  try {
    const mongoose = require('mongoose');

    await mongoose.connection.close();

    console.log(
      '✅ MongoDB connection closed'
    );

    process.exit(0);
  } catch (error) {
    console.error(
      '❌ Shutdown error:',
      error.message
    );

    process.exit(1);
  }
};

process.on(
  'SIGTERM',
  () => shutdown('SIGTERM')
);

process.on(
  'SIGINT',
  () => shutdown('SIGINT')
);

// ============================================================
// EXPORT APP
// ============================================================
module.exports = app;
