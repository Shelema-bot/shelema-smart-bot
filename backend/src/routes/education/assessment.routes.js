const express = require('express');
const {
  getAssessments,
  getAssessmentForPractice,
  submitAssessment,
  getMyHistory,
  createAssessment,
} = require('../../controllers/education/assessment.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getAssessments);
router.get('/history/me', protect, getMyHistory);
router.get('/:id/take', protect, getAssessmentForPractice);
router.post('/:id/submit', protect, submitAssessment);
router.post('/', protect, authorize('admin', 'moderator'), createAssessment);

module.exports = router;
