const express = require('express');
const {
  chatWithTutor,
  generatePracticeQuiz,
  getConversationHistory,
} = require('../../controllers/education/tutor.controller');
const { protect } = require('../../middlewares/auth.middleware');

const router = express.Router();

// All tutor endpoints require authentication: they trigger paid Gemini API
// calls, so anonymous access would allow quota abuse.
router.post('/chat', protect, chatWithTutor);
router.post('/generate-quiz', protect, generatePracticeQuiz);
router.get('/history/:courseId', protect, getConversationHistory);

module.exports = router;
