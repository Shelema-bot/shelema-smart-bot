const express = require('express');
const {
  checkResult,
  createResult,
  getResults,
  deleteResult,
} = require('../controllers/result.controller');
const { protect, optionalProtect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Public / Student result checking
router.get('/check', optionalProtect, checkResult);
router.post('/check', optionalProtect, checkResult);

// Admin-restricted result management
router.get('/', protect, authorize('admin'), getResults);
router.post('/', protect, authorize('admin'), createResult);
router.delete('/:id', protect, authorize('admin'), deleteResult);

module.exports = router;
