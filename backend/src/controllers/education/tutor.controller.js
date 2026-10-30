const aiTutorService = require('../../services/aiTutor.service');
const AiEducationConversation = require('../../models/education/AiEducationConversation');

/**
 * Ask AI Tutor a question with grounded university/course context
 * POST /api/education/tutor/chat
 */
const chatWithTutor = async (req, res, next) => {
  try {
    const { query, courseId, universityId, language } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({ status: 'error', message: 'A prompt or question is required.' });
    }

    const preferredLang = language || (req.user ? req.user.language : 'en');

    // Retrieve or start conversation history
    let conversation = null;
    if (req.user && courseId) {
      conversation = await AiEducationConversation.findOne({
        user: req.user._id,
        course: courseId,
      });
    }

    const historyMessages = conversation ? conversation.messages : [];

    // Call grounded AI tutor
    const result = await aiTutorService.askTutor({
      query: query.trim(),
      courseId,
      universityId,
      language: preferredLang,
      conversationHistory: historyMessages,
    });

    // Save conversation if user is authenticated
    if (req.user) {
      if (!conversation) {
        conversation = new AiEducationConversation({
          user: req.user._id,
          course: courseId || undefined,
          university: universityId || undefined,
          language: preferredLang,
          messages: [],
        });
      }

      conversation.messages.push({
        role: 'user',
        content: query.trim(),
        timestamp: new Date(),
      });

      conversation.messages.push({
        role: 'assistant',
        content: result.answer,
        sourcesUsed: result.sourcesUsed,
        isGrounded: result.isGrounded,
        timestamp: new Date(),
      });

      await conversation.save();
    }

    res.status(200).json({
      status: 'ok',
      answer: result.answer,
      sourcesUsed: result.sourcesUsed,
      isGrounded: result.isGrounded,
      language: result.language,
      courseCode: result.courseCode,
      universityName: result.universityName,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Generate AI Practice Quiz
 * POST /api/education/tutor/generate-quiz
 */
const generatePracticeQuiz = async (req, res, next) => {
  try {
    const { courseId, topic, numberOfQuestions = 3, language } = req.body;
    const preferredLang = language || (req.user ? req.user.language : 'en');

    const quiz = await aiTutorService.generatePracticeQuiz({
      courseId,
      topic,
      numberOfQuestions: Math.min(parseInt(numberOfQuestions, 10) || 3, 10),
      language: preferredLang,
    });

    res.status(200).json({
      status: 'ok',
      quiz,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get AI Tutor conversation history for a course
 * GET /api/education/tutor/history/:courseId
 */
const getConversationHistory = async (req, res, next) => {
  try {
    const conversation = await AiEducationConversation.findOne({
      user: req.user._id,
      course: req.params.courseId,
    }).lean();

    res.status(200).json({
      status: 'ok',
      messages: conversation ? conversation.messages : [],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  chatWithTutor,
  generatePracticeQuiz,
  getConversationHistory,
};
