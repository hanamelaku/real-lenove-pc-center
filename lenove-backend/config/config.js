require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  env: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || '30d',
  admin: {
    phone: process.env.ADMIN_PHONE || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123'
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880,
    path: process.env.UPLOAD_PATH || './uploads'
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
  },
  business: {
    minDeposit: parseFloat(process.env.MIN_DEPOSIT) || 600,
    minWithdrawal: parseFloat(process.env.MIN_WITHDRAWAL) || 250,
    withdrawalFeePercent: parseFloat(process.env.WITHDRAWAL_FEE_PERCENT) || 16,
    withdrawalStartHour: parseInt(process.env.WITHDRAWAL_START_HOUR) || 10,
    withdrawalEndHour: parseInt(process.env.WITHDRAWAL_END_HOUR) || 18,
    registrationBonus: parseFloat(process.env.REGISTRATION_BONUS) || 250,
    referralRates: {
      level1: parseFloat(process.env.REFERRAL_L1) || 22,
      level2: parseFloat(process.env.REFERRAL_L2) || 2,
      level3: parseFloat(process.env.REFERRAL_L3) || 1
    }
  }
};