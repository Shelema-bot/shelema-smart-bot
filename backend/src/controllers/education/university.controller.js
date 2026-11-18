const University = require('../../models/education/University');
const Program = require('../../models/education/Program');
const Course = require('../../models/education/Course');

/**
 * Get all universities with filtering, search and pagination
 * GET /api/education/universities
 */
const getUniversities = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    // Filter by verification status if requested
    if (status) {
      filter.verificationStatus = status;
    }

    // Search query by name, shortCode, or location
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { shortCode: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [universities, total] = await Promise.all([
      University.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .populate('verifiedBy', 'username firstName lastName')
        .lean(),
      University.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      universities,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single university by ID with programs
 * GET /api/education/universities/:id
 */
const getUniversityById = async (req, res, next) => {
  try {
    const university = await University.findById(req.params.id)
      .populate('verifiedBy', 'username firstName lastName')
      .lean();

    if (!university) {
      return res.status(404).json({ status: 'error', message: 'University not found.' });
    }

    const programs = await Program.find({ university: university._id }).lean();
    const courseCount = await Course.countDocuments({ university: university._id });

    res.status(200).json({
      status: 'ok',
      university: {
        ...university,
        programs,
        courseCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new university
 * POST /api/education/universities
 */
const createUniversity = async (req, res, next) => {
  try {
    const { name, shortCode, officialWebsite, location, region, description, sourceUrls } = req.body;

    const existing = await University.findOne({
      $or: [{ name: name.trim() }, { shortCode: shortCode.trim().toUpperCase() }],
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'A university with this name or short code already exists.',
      });
    }

    const university = await University.create({
      name: name.trim(),
      shortCode: shortCode.trim().toUpperCase(),
      officialWebsite: officialWebsite || '',
      location: location.trim(),
      region: region || 'Ethiopia',
      description: description || '',
      sourceUrls: Array.isArray(sourceUrls) ? sourceUrls : sourceUrls ? [sourceUrls] : [],
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending_review',
      verifiedBy: req.user.role === 'admin' ? req.user._id : undefined,
      verifiedAt: req.user.role === 'admin' ? new Date() : undefined,
    });

    res.status(201).json({
      status: 'ok',
      message: 'University created successfully.',
      university,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update university
 * PUT /api/education/universities/:id
 */
const updateUniversity = async (req, res, next) => {
  try {
    const university = await University.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!university) {
      return res.status(404).json({ status: 'error', message: 'University not found.' });
    }

    res.status(200).json({
      status: 'ok',
      message: 'University updated successfully.',
      university,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify or change verification status of a university
 * PATCH /api/education/universities/:id/verify
 */
const verifyUniversity = async (req, res, next) => {
  try {
    const { verificationStatus, notes } = req.body;
    if (!['verified', 'rejected', 'archived', 'pending_review'].includes(verificationStatus)) {
      return res.status(400).json({ status: 'error', message: 'Invalid verification status.' });
    }

    const university = await University.findById(req.params.id);
    if (!university) {
      return res.status(404).json({ status: 'error', message: 'University not found.' });
    }

    university.verificationStatus = verificationStatus;
    if (verificationStatus === 'verified') {
      university.verifiedAt = new Date();
      university.verifiedBy = req.user._id;
    }

    await university.save();

    res.status(200).json({
      status: 'ok',
      message: `University status updated to ${verificationStatus}.`,
      university,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete university
 * DELETE /api/education/universities/:id
 */
const deleteUniversity = async (req, res, next) => {
  try {
    const university = await University.findById(req.params.id);
    if (!university) {
      return res.status(404).json({ status: 'error', message: 'University not found.' });
    }

    await University.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'ok',
      message: 'University deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUniversities,
  getUniversityById,
  createUniversity,
  updateUniversity,
  verifyUniversity,
  deleteUniversity,
};
