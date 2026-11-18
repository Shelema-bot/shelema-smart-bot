const Course = require('../../models/education/Course');
const Program = require('../../models/education/Program');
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

    if (!title || !courseCode || !universityId || !academicYear || !semester) {
      return res.status(400).json({
        status: 'error',
        message: 'Title, course code, university, academic year, and semester are required.',
      });
    }

    // Resolve or auto-create a Program for this university if not specified
    let targetProgramId = programId;
    if (!targetProgramId) {
      let program = await Program.findOne({ university: universityId });
      if (!program) {
        program = await Program.create({
          name: 'Computer Science',
          code: 'CS',
          degreeLevel: 'BSc',
          department: 'Department of Computer Science',
          durationYears: 4,
          university: universityId,
          curriculumVersion: 'Ethiopian Harmonized Modular Curriculum',
          verificationStatus: 'verified',
        });
      }
      targetProgramId = program._id;
    }

    const course = await Course.create({
      title: title.trim(),
      courseCode: courseCode.trim().toUpperCase(),
      description: description || '',
      creditHours: parseInt(creditHours, 10) || 3,
      ects: parseInt(ects, 10) || 5,
      academicYear: parseInt(academicYear, 10),
      semester: parseInt(semester, 10),
      university: universityId,
      program: targetProgramId,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : prerequisites ? [prerequisites] : [],
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : learningObjectives ? [learningObjectives] : [],
      sourceUrl: sourceUrl || '',
      verificationStatus: req.user?.role === 'admin' ? 'verified' : 'pending_review',
      verifiedBy: req.user?.role === 'admin' ? req.user._id : undefined,
      verifiedAt: req.user?.role === 'admin' ? new Date() : undefined,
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
    const updates = { ...req.body };
    if (updates.courseCode) updates.courseCode = updates.courseCode.trim().toUpperCase();
    if (updates.creditHours) updates.creditHours = parseInt(updates.creditHours, 10);
    if (updates.ects) updates.ects = parseInt(updates.ects, 10);
    if (updates.academicYear) updates.academicYear = parseInt(updates.academicYear, 10);
    if (updates.semester) updates.semester = parseInt(updates.semester, 10);

    const course = await Course.findByIdAndUpdate(req.params.id, updates, {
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

/**
 * Delete course
 * DELETE /api/education/courses/:id
 */
const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ status: 'error', message: 'Course not found.' });
    }

    // Clean up associated learning resources and assessments
    await Promise.all([
      LearningResource.deleteMany({ course: course._id }),
      Assessment.deleteMany({ course: course._id }),
      Course.findByIdAndDelete(req.params.id),
    ]);

    res.status(200).json({
      status: 'ok',
      message: 'Course and associated materials deleted successfully.',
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
  deleteCourse,
};
