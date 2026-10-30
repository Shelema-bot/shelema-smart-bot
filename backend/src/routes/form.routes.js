const express = require('express');
const {
  createForm,
  getForms,
  getFormById,
  updateForm,
  deleteForm,
  submitForm,
  getFormSubmissions,
} = require('../controllers/form.controller');
const { protect, optionalProtect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Form browsing and submission
router.get('/', optionalProtect, getForms);
router.get('/:id', optionalProtect, getFormById);
router.post('/:id/submit', optionalProtect, submitForm);

// Admin-restricted form management
router.post('/', protect, authorize('admin'), createForm);
router.put('/:id', protect, authorize('admin'), updateForm);
router.delete('/:id', protect, authorize('admin'), deleteForm);
router.get('/:id/submissions', protect, authorize('admin'), getFormSubmissions);

module.exports = router;
