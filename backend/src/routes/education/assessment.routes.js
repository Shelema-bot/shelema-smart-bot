const express = require('express');
const {
  getAssessments,
  getAssessmentForPractice,
  getAssessmentWithAnswers,
  submitAssessment,
  getMyHistory,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  addQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../../controllers/education/assessment.controller');
const { protect, authorize } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getAssessments);
router.get('/history/me', protect, getMyHistory);
router.get('/:id/take', protect, getAssessmentForPractice);
router.get('/:id/admin', protect, authorize('admin', 'moderator'), getAssessmentWithAnswers);
router.post('/:id/submit', protect, submitAssessment);
router.post('/', protect, authorize('admin', 'moderator'), createAssessment);
router.put('/:id', protect, authorize('admin', 'moderator'), updateAssessment);
router.delete('/:id', protect, authorize('admin', 'moderator'), deleteAssessment);

// Question routes within an assessment
router.post('/:id/questions', protect, authorize('admin', 'moderator'), addQuestion);
router.put('/:id/questions/:questionId', protect, authorize('admin', 'moderator'), updateQuestion);
router.delete('/:id/questions/:questionId', protect, authorize('admin', 'moderator'), deleteQuestion);

module.exports = router;
