const express = require('express');
const {
  telegramLogin,
  adminLogin,
  getMe,
  updateLanguage,
  getAllUsers,
  logout,
} = require('../controllers/auth.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Public auth endpoints
router.post('/telegram-login', telegramLogin);
router.post('/admin-login', adminLogin);
router.post('/logout', logout);

// Authenticated user endpoints
router.get('/me', protect, getMe);
router.put('/language', protect, updateLanguage);

// Administrator only endpoints
router.get('/users', protect, authorize('admin'), getAllUsers);

module.exports = router;
