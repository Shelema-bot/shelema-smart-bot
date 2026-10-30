const express = require('express');
const {
  chatWithTutor,
  generatePracticeQuiz,
  getConversationHistory,
} = require('../../controllers/education/tutor.controller');
const { protect } = require('../../middlewares/auth.middleware');

const router = express.Router();

router.post('/chat', chatWithTutor);
router.post('/generate-quiz', generatePracticeQuiz);
router.get('/history/:courseId', protect, getConversationHistory);

module.exports = router;
