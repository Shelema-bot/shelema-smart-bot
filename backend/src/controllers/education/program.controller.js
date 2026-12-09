const Program = require('../../models/education/Program');
const Course = require('../../models/education/Course');

/**
 * Get programs with filtering
 * GET /api/education/programs
 */
const getPrograms = async (req, res, next) => {
  try {
    const { universityId, degreeLevel, educationLevel } = req.query;
    const filter = {};

    if (universityId) {
      filter.university = universityId;
    }
    if (degreeLevel) {
      filter.degreeLevel = degreeLevel;
    }
    if (educationLevel) {
      filter.educationLevel = educationLevel;
    }

    const programs = await Program.find(filter)
      .populate('university', 'name shortCode location')
      .populate('verifiedBy', 'username firstName lastName')
      .sort({ name: 1 })
      .lean();

    res.status(200).json({
      status: 'ok',
      total: programs.length,
      programs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single program by ID
 * GET /api/education/programs/:id
 */
const getProgramById = async (req, res, next) => {
  try {
    const program = await Program.findById(req.params.id)
      .populate('university')
      .populate('verifiedBy', 'username firstName lastName')
      .lean();

    if (!program) {
      return res.status(404).json({ status: 'error', message: 'Program not found.' });
    }

    const courses = await Course.find({ program: program._id }).sort({ academicYear: 1, semester: 1 }).lean();

    res.status(200).json({
      status: 'ok',
      program: {
        ...program,
        courses,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a program
 * POST /api/education/programs
 */
const createProgram = async (req, res, next) => {
  try {
    const {
      name,
      code,
      degreeLevel,
      educationLevel,
      department,
      durationYears,
      universityId,
      curriculumVersion,
      effectiveAcademicYear,
      description,
      sourceUrls,
    } = req.body;

    const program = await Program.create({
      name: name || 'Computer Science',
      code: code || 'CS',
      degreeLevel: degreeLevel || 'BSc',
      educationLevel: educationLevel || 'university',
      department: department || 'Department of Computer Science',
      durationYears: durationYears || 4,
      university: universityId,
      curriculumVersion: curriculumVersion || 'Harmonized Modular Curriculum',
      effectiveAcademicYear: effectiveAcademicYear || '2021/2022',
      description: description || '',
      sourceUrls: Array.isArray(sourceUrls) ? sourceUrls : sourceUrls ? [sourceUrls] : [],
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending_review',
      verifiedBy: req.user.role === 'admin' ? req.user._id : undefined,
      verifiedAt: req.user.role === 'admin' ? new Date() : undefined,
    });

    res.status(201).json({
      status: 'ok',
      message: 'Program created successfully.',
      program,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPrograms,
  getProgramById,
  createProgram,
};
