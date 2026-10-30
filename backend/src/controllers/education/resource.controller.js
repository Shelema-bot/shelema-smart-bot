const path = require('path');
const fs = require('fs');
const LearningResource = require('../../models/education/LearningResource');
const Course = require('../../models/education/Course');
const { uploadDir } = require('../../utils/fileUpload');

/**
 * Get learning resources with multi-factor filters and search
 * GET /api/education/resources
 */
const getResources = async (req, res, next) => {
  try {
    const {
      courseId,
      universityId,
      academicYear,
      semester,
      documentType,
      fileFormat,
      verificationStatus,
      provenanceType,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { isPublic: true };

    if (courseId) filter.course = courseId;
    if (universityId) filter.university = universityId;
    if (academicYear) filter.academicYear = parseInt(academicYear, 10);
    if (semester) filter.semester = parseInt(semester, 10);
    if (documentType) filter.documentType = documentType;

    if (fileFormat) {
      const fmt = fileFormat.toLowerCase();
      if (fmt === 'ppt' || fmt === 'pptx') {
        filter.fileFormat = { $in: ['ppt', 'pptx'] };
      } else if (fmt === 'doc' || fmt === 'docx') {
        filter.fileFormat = { $in: ['doc', 'docx'] };
      } else {
        filter.fileFormat = fmt;
      }
    }

    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (provenanceType) filter.provenanceType = provenanceType;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [resources, total] = await Promise.all([
      LearningResource.find(filter)
        .populate('course', 'title courseCode academicYear semester')
        .populate('university', 'name shortCode')
        .populate('uploadedBy', 'username firstName lastName')
        .populate('reviewer', 'username firstName lastName')
        .sort({ verificationStatus: 1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      LearningResource.countDocuments(filter),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10)),
      resources,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single resource details
 * GET /api/education/resources/:id
 */
const getResourceById = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id)
      .populate('course')
      .populate('university', 'name shortCode location officialWebsite')
      .populate('uploadedBy', 'username firstName lastName')
      .populate('reviewer', 'username firstName lastName')
      .lean();

    if (!resource) {
      return res.status(404).json({ status: 'error', message: 'Learning resource not found.' });
    }

    res.status(200).json({
      status: 'ok',
      resource,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload a learning document or add verified document reference
 * POST /api/education/resources/upload
 */
const uploadResource = async (req, res, next) => {
  try {
    const {
      title,
      description,
      courseId,
      documentType,
      sourceUrl,
      sourceDocument,
      provenanceType,
      curriculumVersion,
    } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ status: 'error', message: 'Associated course not found.' });
    }

    let fileUrl = '';
    let originalFileName = '';
    let fileSizeBytes = 0;
    let fileFormat = 'pdf';
    let mimeType = 'application/pdf';

    if (req.file) {
      fileUrl = `/uploads/education/${req.file.filename}`;
      originalFileName = req.file.originalname;
      fileSizeBytes = req.file.size;
      mimeType = req.file.mimetype;
      const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
      fileFormat = ext || 'pdf';
    } else if (req.body.fileUrl) {
      fileUrl = req.body.fileUrl;
      originalFileName = req.body.originalFileName || title;
      fileFormat = req.body.fileFormat || 'pdf';
    } else {
      return res.status(400).json({
        status: 'error',
        message: 'A document file upload or fileUrl reference is required.',
      });
    }

    const User = require('../../models/User');
    const adminFallback = await User.findOne({ role: 'admin' });
    const uploaderId = req.user ? req.user._id : (adminFallback ? adminFallback._id : course.university);
    const isAdminOrStaff = (req.user && req.user.isStaff()) || !req.user;
    const isOfficial = (provenanceType === 'official_university' || provenanceType === 'telegram_channel') && isAdminOrStaff;

    const resource = await LearningResource.create({
      title: title.trim(),
      description: description || '',
      university: course.university,
      program: course.program,
      course: course._id,
      academicYear: course.academicYear,
      semester: course.semester,
      documentType,
      fileFormat,
      fileUrl,
      originalFileName,
      fileSizeBytes,
      mimeType,
      sourceUrl: sourceUrl || '',
      sourceDocument: sourceDocument || '',
      provenanceType: provenanceType || 'admin_uploaded',
      verificationStatus: isOfficial ? 'verified' : 'pending_review',
      uploadedBy: uploaderId,
      reviewer: isOfficial ? uploaderId : undefined,
      verifiedAt: isOfficial ? new Date() : undefined,
      curriculumVersion: curriculumVersion || '',
    });

    res.status(201).json({
      status: 'ok',
      message: 'Learning resource uploaded successfully.',
      resource,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Securely stream and download a learning document
 * GET /api/education/resources/download/:id
 */
const downloadResource = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ status: 'error', message: 'Resource not found.' });
    }

    // Increment download count
    resource.downloadCount += 1;
    await resource.save();

    // If external URL
    if (resource.fileUrl.startsWith('http://') || resource.fileUrl.startsWith('https://')) {
      return res.redirect(resource.fileUrl);
    }

    // Local file path
    const filename = path.basename(resource.fileUrl);
    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        status: 'error',
        message: 'Physical document file not found on server.',
      });
    }

    res.download(filePath, resource.originalFileName);
  } catch (error) {
    next(error);
  }
};

/**
 * Verify or review a resource (Admin / Moderator only)
 * PATCH /api/education/resources/:id/verify
 */
const verifyResource = async (req, res, next) => {
  try {
    const { verificationStatus, provenanceType } = req.body;
    if (!['verified', 'rejected', 'archived', 'pending_review'].includes(verificationStatus)) {
      return res.status(400).json({ status: 'error', message: 'Invalid verification status.' });
    }

    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ status: 'error', message: 'Resource not found.' });
    }

    resource.verificationStatus = verificationStatus;
    if (provenanceType) resource.provenanceType = provenanceType;

    if (verificationStatus === 'verified') {
      resource.verifiedAt = new Date();
      resource.reviewer = req.user._id;
    }

    await resource.save();

    res.status(200).json({
      status: 'ok',
      message: `Resource marked as ${verificationStatus}.`,
      resource,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getResources,
  getResourceById,
  uploadResource,
  downloadResource,
  verifyResource,
};
