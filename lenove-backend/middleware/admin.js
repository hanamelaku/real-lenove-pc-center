const jwt = require('jsonwebtoken');
const config = require('../config/config');

const protectAdmin = (req, res, next) => {
  try {
    const adminToken = req.headers['x-admin-token'];
    if (!adminToken) return res.status(401).json({ success: false, message: 'Admin auth required' });

    const decoded = jwt.verify(adminToken, config.jwtSecret);
    if (!decoded.isAdmin) return res.status(403).json({ success: false, message: 'Invalid admin' });

    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Admin auth failed' });
  }
};

module.exports = { protectAdmin };