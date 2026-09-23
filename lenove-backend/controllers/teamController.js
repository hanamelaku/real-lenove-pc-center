const User = require('../models/User');
const Commission = require('../models/Commission');

// @desc    Get team info
// @route   GET /api/team
// @access  Private
exports.getTeamInfo = async (req, res, next) => {
  try {
    const userId = req.user._id;
    
    // Level 1
    const level1Users = await User.find({ referrer: userId })
      .select('phone balance isActive createdAt');
    
    const level1Ids = level1Users.map(u => u._id);
    
    // Level 2
    const level2Users = await User.find({ referrer: { $in: level1Ids } })
      .select('phone balance isActive createdAt');
    
    const level2Ids = level2Users.map(u => u._id);
    
    // Level 3
    const level3Users = await User.find({ referrer: { $in: level2Ids } })
      .select('phone balance isActive createdAt');
    
    // Get commissions
    const commissions = await Commission.find({ earner: userId });
    
    const level1Income = commissions
      .filter(c => c.level === 1)
      .reduce((sum, c) => sum + c.amount, 0);
    
    const level2Income = commissions
      .filter(c => c.level === 2)
      .reduce((sum, c) => sum + c.amount, 0);
    
    const level3Income = commissions
      .filter(c => c.level === 3)
      .reduce((sum, c) => sum + c.amount, 0);
    
    res.json({
      success: true,
      data: {
        referralCode: req.user.referralCode,
        referralLink: `https://lenovepccenter.com/register?ref=${req.user.referralCode}`,
        levels: {
          level1: {
            count: level1Users.length,
            income: level1Income,
            users: level1Users.map(u => ({
              phone: u.getMaskedPhone(),
              isActive: u.isActive,
              joinedAt: u.createdAt
            }))
          },
          level2: {
            count: level2Users.length,
            income: level2Income,
            users: level2Users.map(u => ({
              phone: u.getMaskedPhone(),
              isActive: u.isActive,
              joinedAt: u.createdAt
            }))
          },
          level3: {
            count: level3Users.length,
            income: level3Income,
            users: level3Users.map(u => ({
              phone: u.getMaskedPhone(),
              isActive: u.isActive,
              joinedAt: u.createdAt
            }))
          }
        },
        totals: {
          users: level1Users.length + level2Users.length + level3Users.length,
          income: level1Income + level2Income + level3Income
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get team members list
// @route   GET /api/team/members
// @access  Private
exports.getTeamMembers = async (req, res, next) => {
  try {
    const { level, page = 1, limit = 20 } = req.query;
    const userId = req.user._id;
    
    let userIds = [];
    
    if (!level || level === '1') {
      const level1 = await User.find({ referrer: userId }).select('_id');
      userIds = level1.map(u => u._id);
    } else if (level === '2') {
      const level1 = await User.find({ referrer: userId }).select('_id');
      const level2 = await User.find({ referrer: { $in: level1.map(u => u._id) } }).select('_id');
      userIds = level2.map(u => u._id);
    } else if (level === '3') {
      const level1 = await User.find({ referrer: userId }).select('_id');
      const level2 = await User.find({ referrer: { $in: level1.map(u => u._id) } }).select('_id');
      const level3 = await User.find({ referrer: { $in: level2.map(u => u._id) } }).select('_id');
      userIds = level3.map(u => u._id);
    }
    
    const total = userIds.length;
    const skip = (page - 1) * limit;
    
    const users = await User.find({ _id: { $in: userIds } })
      .select('phone isActive createdAt totalInvested')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: {
        members: users.map(u => ({
          phone: u.getMaskedPhone(),
          isActive: u.isActive,
          totalInvested: u.totalInvested,
          joinedAt: u.createdAt
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};