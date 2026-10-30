const Course = require('../../models/education/Course');
const LearningResource = require('../../models/education/LearningResource');
const Assessment = require('../../models/education/Assessment');

/**
 * Get courses with university/program/year/semester filters and search
 * GET /api/education/courses
 */
const getCourses = async (req, res, next) => {
  try {
    const {
      universityId,
      programId,
      academicYear,
      semester,
      search,
      page = 1,
      limit = 30,
    } = req.query;

    const filter = {};

    if (universityId) filter.university = universityId;
    if (programId) filter.program = programId;
    if (academicYear) filter.academicYear = parseInt(academicYear, 10);
    if (semester) filter.semester = parseInt(semester, 10);

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { courseCode: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate('university', 'name shortCode location')
        .populate('program', 'name degreeLevel department')
        .sort({ academicYear: 1, semester: 1, courseCode: 1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Course.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      courses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single course by ID with summary of resources and assessments
 * GET /api/education/courses/:id
 */
const getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('university', 'name shortCode location officialWebsite')
      .populate('program', 'name degreeLevel department curriculumVersion')
      .populate('verifiedBy', 'username firstName lastName')
      .lean();

    if (!course) {
      return res.status(404).json({ status: 'error', message: 'Course not found.' });
    }

    // Aggregate learning resources by documentType
    const [resourcesCount, assessmentsCount, recentResources] = await Promise.all([
      LearningResource.countDocuments({ course: course._id, isPublic: true }),
      Assessment.countDocuments({ course: course._id }),
      LearningResource.find({ course: course._id, isPublic: true })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    res.status(200).json({
      status: 'ok',
      course: {
        ...course,
        resourcesCount,
        assessmentsCount,
        recentResources,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new course
 * POST /api/education/courses
 */
const createCourse = async (req, res, next) => {
  try {
    const {
      title,
      courseCode,
      description,
      creditHours,
      ects,
      academicYear,
      semester,
      universityId,
      programId,
      prerequisites,
      learningObjectives,
      sourceUrl,
    } = req.body;

    const course = await Course.create({
      title: title.trim(),
      courseCode: courseCode.trim().toUpperCase(),
      description: description || '',
      creditHours: parseInt(creditHours, 10) || 3,
      ects: parseInt(ects, 10) || 5,
      academicYear: parseInt(academicYear, 10),
      semester: parseInt(semester, 10),
      university: universityId,
      program: programId,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : prerequisites ? [prerequisites] : [],
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : learningObjectives ? [learningObjectives] : [],
      sourceUrl: sourceUrl || '',
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending_review',
      verifiedBy: req.user.role === 'admin' ? req.user._id : undefined,
      verifiedAt: req.user.role === 'admin' ? new Date() : undefined,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Course created successfully.',
      course,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update course
 * PUT /api/education/courses/:id
 */
const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!course) {
      return res.status(404).json({ status: 'error', message: 'Course not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: 'Course updated successfully.',
      course,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
};
