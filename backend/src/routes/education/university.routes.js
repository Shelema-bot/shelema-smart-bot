const express = require('express');
const {
  getUniversities,
  getUniversityById,
  createUniversity,
  updateUniversity,
  verifyUniversity,
  deleteUniversity,
} = require('../../controllers/education/university.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getUniversities);
router.get('/:id', getUniversityById);
router.post('/', protect, authorize('admin', 'moderator'), createUniversity);
router.put('/:id', protect, authorize('admin', 'moderator'), updateUniversity);
router.patch('/:id/verify', protect, authorize('admin'), verifyUniversity);
router.delete('/:id', protect, authorize('admin'), deleteUniversity);

module.exports = router;
