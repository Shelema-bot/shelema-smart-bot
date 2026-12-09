const Assessment = require('../../models/education/Assessment');
const Question = require('../../models/education/Question');
const StudentProgress = require('../../models/education/StudentProgress');
const Course = require('../../models/education/Course');

/**
 * Get assessments with filters (course, university, type, difficulty)
 * GET /api/education/assessments
 */
const getAssessments = async (req, res, next) => {
  try {
    const { courseId, universityId, educationLevel, assessmentType, difficulty, page = 1, limit = 40 } = req.query;
    const filter = {};

    if (courseId) filter.course = courseId;
    if (universityId) filter.university = universityId;
    if (educationLevel) filter.educationLevel = educationLevel;
    if (assessmentType) filter.assessmentType = assessmentType;
    if (difficulty) filter.difficulty = difficulty;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [assessments, total] = await Promise.all([
      Assessment.find(filter)
        .populate('course', 'title courseCode academicYear semester educationLevel')
        .populate('university', 'name shortCode')
        .populate('createdBy', 'username firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Assessment.countDocuments(filter),
    ]);

    // Attach question count to each assessment
    const assessmentIds = assessments.map((a) => a._id);
    const questionCounts = await Question.aggregate([
      { $match: { assessment: { $in: assessmentIds } } },
      { $group: { _id: '$assessment', count: { $sum: 1 } } },
    ]);

    const countMap = questionCounts.reduce((acc, curr) => {
      acc[curr._id.toString()] = curr.count;
      return acc;
    }, {});

    const enriched = assessments.map((a) => ({
      ...a,
      questionCount: countMap[a._id.toString()] || 0,
    }));

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      assessments: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Start assessment practice: Returns sanitized questions (no answer keys leak!)
 * GET /api/education/assessments/:id/take
 */
const getAssessmentForPractice = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('course', 'title courseCode')
      .populate('university', 'name shortCode')
      .lean();

    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    // Questions query without answer keys (isCorrect & correctAnswerText remain hidden!)
    const questions = await Question.find({ assessment: assessment._id })
      .sort({ order: 1 })
      .lean();

    // Sanitize option choices just in case
    const sanitizedQuestions = questions.map((q) => ({
      id: q._id,
      questionType: q.questionType,
      questionText: q.questionText,
      points: q.points,
      subjectArea: q.subjectArea,
      options: (q.options || []).map((opt) => ({
        optionId: opt.optionId,
        text: opt.text,
      })),
    }));

    res.status(200).json({
      status: 'ok',
      assessment: {
        id: assessment._id,
        title: assessment.title,
        instructions: assessment.instructions,
        assessmentType: assessment.assessmentType,
        timeLimitMinutes: assessment.timeLimitMinutes,
        totalMarks: assessment.totalMarks,
        difficulty: assessment.difficulty,
        course: assessment.course,
        university: assessment.university,
        isAiGenerated: assessment.isAiGenerated,
        provenance: assessment.provenance,
        questionCount: sanitizedQuestions.length,
      },
      questions: sanitizedQuestions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Submit assessment answers: Evaluates, scores, persists attempt, and reveals review
 * POST /api/education/assessments/:id/submit
 */
const submitAssessment = async (req, res, next) => {
  try {
    const { answers = [], timeSpentSeconds = 0 } = req.body;
    const assessment = await Assessment.findById(req.params.id);

    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    // Retrieve questions WITH protected answer keys
    const questions = await Question.find({ assessment: assessment._id })
      .select('+options.isCorrect +correctAnswerText')
      .lean();

    const answersMap = answers.reduce((acc, a) => {
      acc[a.questionId] = a;
      return acc;
    }, {});

    let totalScore = 0;
    let totalPossible = 0;
    const evaluatedAnswers = [];

    for (const q of questions) {
      const qId = q._id.toString();
      const submission = answersMap[qId] || {};
      const maxPoints = q.points || 1;
      totalPossible += maxPoints;

      let isCorrect = false;
      let pointsEarned = 0;
      let explanation = q.generalExplanation || '';

      if (q.questionType === 'multiple_choice' || q.questionType === 'true_false') {
        const correctOpt = (q.options || []).find((opt) => opt.isCorrect);
        if (correctOpt && submission.selectedOptionId === correctOpt.optionId) {
          isCorrect = true;
          pointsEarned = maxPoints;
        }
        if (correctOpt && correctOpt.explanation) {
          explanation = correctOpt.explanation;
        }
      } else if (q.questionType === 'short_answer' || q.questionType === 'fill_in_the_blank') {
        const expected = (q.correctAnswerText || '').trim().toLowerCase();
        const provided = (submission.textAnswer || '').trim().toLowerCase();
        if (expected && provided === expected) {
          isCorrect = true;
          pointsEarned = maxPoints;
        }
      }

      if (isCorrect) {
        totalScore += pointsEarned;
      }

      evaluatedAnswers.push({
        question: q._id,
        selectedOptionId: submission.selectedOptionId,
        textAnswer: submission.textAnswer,
        isCorrect,
        pointsEarned,
        maxPoints,
        explanation,
      });
    }

    const percentage = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
    const passed = percentage >= 50;

    // Save student attempt to MongoDB
    const progress = await StudentProgress.create({
      user: req.user._id,
      assessment: assessment._id,
      course: assessment.course,
      university: assessment.university,
      answers: evaluatedAnswers,
      score: totalScore,
      totalPossible,
      percentage,
      passed,
      timeSpentSeconds,
    });

    res.status(200).json({
      status: 'ok',
      message: 'Assessment submitted and graded successfully.',
      result: {
        progressId: progress._id,
        score: totalScore,
        totalPossible,
        percentage,
        passed,
        timeSpentSeconds,
        answers: evaluatedAnswers,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get student's assessment practice history
 * GET /api/education/assessments/history/me
 */
const getMyHistory = async (req, res, next) => {
  try {
    const history = await StudentProgress.find({ user: req.user._id })
      .populate('assessment', 'title assessmentType difficulty')
      .populate('course', 'title courseCode')
      .populate('university', 'name shortCode')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      status: 'ok',
      history,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create assessment (Admin / Moderator)
 * POST /api/education/assessments
 */
const createAssessment = async (req, res, next) => {
  try {
    const {
      title,
      instructions,
      courseId,
      assessmentType,
      timeLimitMinutes,
      totalMarks,
      difficulty,
      provenance,
      isAiGenerated,
      questions = [],
    } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ status: 'error', message: 'Associated course not found.' });
    }

    const assessment = await Assessment.create({
      title: title.trim(),
      instructions: instructions || '',
      university: course.university,
      program: course.program,
      course: course._id,
      educationLevel: course.educationLevel || 'university',
      academicYear: course.academicYear,
      semester: course.semester,
      assessmentType,
      timeLimitMinutes: timeLimitMinutes || 30,
      totalMarks: totalMarks || 100,
      difficulty: difficulty || 'intermediate',
      provenance: provenance || 'Community / Practice Materials',
      isAiGenerated: Boolean(isAiGenerated),
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending_review',
      createdBy: req.user._id,
    });

    // Add questions if provided
    if (Array.isArray(questions) && questions.length > 0) {
      const formattedQuestions = questions.map((q, idx) => ({
        assessment: assessment._id,
        questionType: q.questionType || 'multiple_choice',
        questionText: q.questionText,
        options: q.options || [],
        correctAnswerText: q.correctAnswerText || '',
        generalExplanation: q.generalExplanation || '',
        points: q.points || 1,
        subjectArea: q.subjectArea || '',
        order: idx + 1,
      }));

      await Question.insertMany(formattedQuestions);
    }

    res.status(201).json({
      status: 'ok',
      message: 'Assessment created successfully.',
      assessment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get assessment with full questions and answers (Admin mode)
 * GET /api/education/assessments/:id/admin
 */
const getAssessmentWithAnswers = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('course', 'title courseCode academicYear semester')
      .populate('university', 'name shortCode')
      .populate('createdBy', 'username firstName lastName')
      .lean();

    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    const questions = await Question.find({ assessment: assessment._id })
      .select('+options.isCorrect +correctAnswerText')
      .sort({ order: 1 })
      .lean();

    res.status(200).json({
      status: 'ok',
      assessment,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update assessment metadata
 * PUT /api/education/assessments/:id
 */
const updateAssessment = async (req, res, next) => {
  try {
    const assessment = await Assessment.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    })
      .populate('course', 'title courseCode')
      .populate('university', 'name shortCode');

    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: 'Assessment updated successfully.',
      assessment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete assessment and all associated questions
 * DELETE /api/education/assessments/:id
 */
const deleteAssessment = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    await Promise.all([
      Question.deleteMany({ assessment: assessment._id }),
      StudentProgress.deleteMany({ assessment: assessment._id }),
      Assessment.findByIdAndDelete(req.params.id),
    ]);

    res.status(200).json({
      status: 'ok',
      message: 'Assessment and all associated questions deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add question to an assessment
 * POST /api/education/assessments/:id/questions
 */
const addQuestion = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ status: 'error', message: 'Assessment not found.' });
    }

    const count = await Question.countDocuments({ assessment: assessment._id });
    const {
      questionText,
      questionType = 'multiple_choice',
      options = [],
      correctAnswerText,
      generalExplanation,
      points = 1,
      subjectArea,
    } = req.body;

    const question = await Question.create({
      assessment: assessment._id,
      questionText: (questionText || '').trim(),
      questionType,
      options,
      correctAnswerText: correctAnswerText || '',
      generalExplanation: generalExplanation || '',
      points: points || 1,
      subjectArea: subjectArea || '',
      order: count + 1,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Question added successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update question in an assessment
 * PUT /api/education/assessments/:id/questions/:questionId
 */
const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findOneAndUpdate(
      { _id: req.params.questionId, assessment: req.params.id },
      req.body,
      { returnDocument: 'after', runValidators: true }
    ).select('+options.isCorrect +correctAnswerText');

    if (!question) {
      return res.status(404).json({ status: 'error', message: 'Question not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: 'Question updated successfully.',
      question,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete question from an assessment
 * DELETE /api/education/assessments/:id/questions/:questionId
 */
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findOneAndDelete({
      _id: req.params.questionId,
      assessment: req.params.id,
    });

    if (!question) {
      return res.status(404).json({ status: 'error', message: 'Question not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: 'Question deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
