const Result = require('../models/Result');

/**
 * Check student result by Student ID or Email
 * GET /api/results/check?query=... or POST /api/results/check
 */
const checkResult = async (req, res, next) => {
  try {
    const rawQuery = (req.query.query || req.body.query || '').trim();

    if (!rawQuery) {
      return res.status(400).json({
        status: 'error',
        message: 'Student ID or university email is required to check results.',
      });
    }

    // Match either studentId (case-insensitive) or email (lowercase)
    const sanitized = rawQuery.replace(/[^a-zA-Z0-9@._/-]/g, '');
    const isEmail = sanitized.includes('@');

    let filter;
    if (isEmail) {
      filter = { email: sanitized.toLowerCase() };
    } else {
      filter = {
        $or: [
          { studentId: { $regex: new RegExp(`^${sanitized.replace('/', '\\/')}$`, 'i') } },
          { email: sanitized.toLowerCase() },
        ],
      };
    }

    const result = await Result.findOne(filter).sort({ createdAt: -1 }).lean();

    if (!result) {
      return res.status(404).json({
        status: 'error',
        message: 'No result found for this email/ID. Please check with the administration.',
        query: rawQuery,
      });
    }

    res.status(200).json({
      status: 'ok',
      result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create or publish student result (Admin only)
 * POST /api/results
 */
const createResult = async (req, res, next) => {
  try {
    const {
      studentId,
      email,
      fullName,
      university,
      department,
      academicYear,
      semester,
      courses,
      gpa,
      cgpa,
      status,
      remarks,
    } = req.body;

    if (!studentId || !fullName || !semester || gpa === undefined) {
      return res.status(400).json({
        status: 'error',
        message: 'studentId, fullName, semester, and gpa are required fields.',
      });
    }

    if (!Array.isArray(courses) || courses.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'A list of courses with grades is required.',
      });
    }

    const result = await Result.create({
      studentId: studentId.trim().toUpperCase(),
      email: email ? email.trim().toLowerCase() : undefined,
      fullName: fullName.trim(),
      university: (university || 'Haramaya University').trim(),
      department: (department || 'Computer Science').trim(),
      academicYear: (academicYear || '2025/2026').trim(),
      semester: semester.trim(),
      courses,
      gpa: parseFloat(gpa),
      cgpa: cgpa !== undefined ? parseFloat(cgpa) : parseFloat(gpa),
      status: status || 'Promoted',
      remarks: remarks || '',
    });

    res.status(201).json({
      status: 'ok',
      message: 'Student result published successfully.',
      result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all results with pagination (Admin only)
 * GET /api/results
 */
const getResults = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, department, semester, search } = req.query;
    const filter = {};

    if (department) filter.department = department;
    if (semester) filter.semester = semester;
    if (search) {
      filter.$or = [
        { studentId: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [results, total] = await Promise.all([
      Result.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Result.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      results,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a student result (Admin only)
 * DELETE /api/results/:id
 */
const deleteResult = async (req, res, next) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ status: 'error', message: 'Result record not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: `Result for student ${result.studentId} deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkResult,
  createResult,
  getResults,
  deleteResult,
};
