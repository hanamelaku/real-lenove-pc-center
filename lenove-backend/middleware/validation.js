const { body, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }
  next();
};

const registerValidation = [
  body('phone').trim().isLength({ min: 9, max: 15 }).withMessage('Phone must be 9-15 digits'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
  validate
];

const loginValidation = [
  body('phone').trim().notEmpty().withMessage('Phone required'),
  body('password').notEmpty().withMessage('Password required'),
  validate
];

const rechargeValidation = [
  body('amount').isFloat({ min: 600 }).withMessage('Minimum recharge is ETB 600'),
  body('ftNumber').trim().notEmpty().withMessage('FT number is required'),
  validate
];

const withdrawalValidation = [
  body('amount').isFloat({ min: 250 }).withMessage('Minimum withdrawal is ETB 250'),
  validate
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  rechargeValidation,
  withdrawalValidation
};