const express = require('express');
const router = express.Router();
const {
  getTeamInfo,
  getTeamMembers
} = require('../controllers/teamController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getTeamInfo);
router.get('/members', protect, getTeamMembers);

module.exports = router;