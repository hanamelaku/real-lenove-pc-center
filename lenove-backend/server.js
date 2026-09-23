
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

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const rechargeRoutes = require('./routes/recharges');
const withdrawalRoutes = require('./routes/withdrawals');
const teamRoutes = require('./routes/team');
const giftCodeRoutes = require('./routes/giftCodes');
const transactionRoutes = require('./routes/transactions');
const adminRoutes = require('./routes/admin');

const app = express();

// ============================================================
// PATHS
// ============================================================
const FRONTEND_PATH = path.join(__dirname, '..', 'lenove-frontend');

// Create uploads directory if not exists
if (!fs.existsSync(config.upload.path)) {
  fs.mkdirSync(config.upload.path, { recursive: true });
}

// ============================================================
// DATABASE
// ============================================================
connectDB();

// ============================================================
// SECURITY & MIDDLEWARE
// ============================================================
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));

app.use(cors({
  origin: '*',
  credentials: false
}));

app.use(compression());

if (config.env === 'development') {
  app.use(morgan('dev'));
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { success: false, message: 'Too many requests' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { success: false, message: 'Too many login attempts' }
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
// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(express.static(FRONTEND_PATH, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
  }
}));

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
  res.json({
    success: true,
    message: 'LENOVE PC CENTER API is running',
    timestamp: new Date().toISOString(),
    environment: config.env
  });
});

// ============================================================
// FRONTEND ROUTES (before 404!)
// FRONTEND ROUTES
app.get('/', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});
app.get('/login', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'index.html'));
});

// ADMIN ROUTES
app.get('/admin', (req, res) => {
  res.redirect('/admin/');
});
app.get('/admin/', (req, res) => {
  res.sendFile(path.join(FRONTEND_PATH, 'admin', 'index.html'));
});

// ============================================================
// 404 HANDLER (must be LAST)
// ============================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ============================================================
// ERROR HANDLER (must be LAST)
// ============================================================
app.use(errorHandler);

// ============================================================
// START SERVER
// ============================================================
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║   🚀 LENOVE PC CENTER API                    ║
  ║   ─────────────────────────────────────────  ║
  ║   Port: ${PORT}                              ║
  ║   Env:  ${config.env}                        ║
  ║   Time: ${new Date().toISOString()}          ║
  ╚══════════════════════════════════════════════╝
  `);
  startEarningsCron();
});

// ============================================================
// ERROR HANDLING
// ============================================================
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err.message);
});
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err.message);
});

module.exports = app;