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
      educationLevel,
      academicYear,
      semester,
      documentType,
      fileFormat,
      verificationStatus,
      provenanceType,
      search,
      page = 1,
      limit = 40,
    } = req.query;

    const filter = { isPublic: true };

    if (courseId) filter.course = courseId;
    if (universityId) filter.university = universityId;
    if (educationLevel) filter.educationLevel = educationLevel;
    if (academicYear) filter.academicYear = parseInt(academicYear, 10);
    if (semester) filter.semester = parseInt(semester, 10);
    if (documentType) filter.documentType = documentType;

    if (fileFormat) {
      const fmt = fileFormat.toLowerCase();
      if (fmt === 'ppt' || fmt === 'pptx') {
        filter.fileFormat = { $in: ['ppt', 'pptx'] };
      } else if (fmt === 'doc' || fmt === 'docx') {
        filter.fileFormat = { $in: ['doc', 'docx'] };
      } else if (fmt === 'video' || fmt === 'youtube') {
        filter.fileFormat = { $in: ['mp4', 'webm', 'mkv', 'mov', 'video', 'youtube'] };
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
        .populate('course', 'title courseCode academicYear semester educationLevel')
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
 * Upload a learning document, exam paper, or video tutorial
 * POST /api/education/resources/upload
 */
const uploadResource = async (req, res, next) => {
  try {
    const {
      title,
      description,
      courseId,
      documentType = 'lecture_notes',
      sourceUrl,
      sourceDocument,
      provenanceType,
      curriculumVersion,
      videoUrl,
      instructorName,
      durationMinutes,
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
    } else if (req.body.fileUrl || videoUrl) {
      fileUrl = req.body.fileUrl || videoUrl;
      originalFileName = req.body.originalFileName || title;
      if (videoUrl || documentType === 'video_tutorial') {
        const isYT = /youtu\.?be/i.test(fileUrl);
        fileFormat = isYT ? 'youtube' : (req.body.fileFormat || 'video');
        mimeType = isYT ? 'text/html' : 'video/mp4';
      } else {
        fileFormat = req.body.fileFormat || 'pdf';
      }
    } else {
      return res.status(400).json({
        status: 'error',
        message: 'A file upload, video URL, or document link is required.',
      });
    }

    const User = require('../../models/User');
    const adminFallback = await User.findOne({ role: 'admin' });
    const uploaderId = req.user ? req.user._id : (adminFallback ? adminFallback._id : course.university);
    const isAdminOrStaff = (req.user && (req.user.role === 'admin' || req.user.role === 'moderator' || (req.user.isStaff && req.user.isStaff()))) || !req.user;
    const isOfficial = (provenanceType === 'official_university' || provenanceType === 'telegram_channel' || provenanceType === 'youtube_channel') && isAdminOrStaff;

    const resource = await LearningResource.create({
      title: title.trim(),
      description: description || '',
      university: course.university,
      program: course.program,
      course: course._id,
      educationLevel: course.educationLevel || 'university',
      academicYear: course.academicYear,
      semester: course.semester,
      documentType,
      fileFormat,
      fileUrl,
      videoUrl: videoUrl || (fileFormat === 'youtube' || fileFormat === 'video' ? fileUrl : ''),
      instructorName: instructorName || '',
      durationMinutes: durationMinutes ? parseInt(durationMinutes, 10) : 0,
      originalFileName,
      fileSizeBytes,
      mimeType,
      sourceUrl: sourceUrl || '',
      sourceDocument: sourceDocument || '',
      provenanceType: provenanceType || (isAdminOrStaff ? 'admin_uploaded' : 'admin_uploaded'),
      verificationStatus: isAdminOrStaff ? 'verified' : (isOfficial ? 'verified' : 'pending_review'),
      uploadedBy: uploaderId,
      reviewer: isAdminOrStaff ? uploaderId : undefined,
      verifiedAt: isAdminOrStaff ? new Date() : undefined,
      curriculumVersion: curriculumVersion || '',
    });

    res.status(201).json({
      status: 'ok',
      message: 'Resource uploaded successfully.',
      resource,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing learning resource or video tutorial
 * PUT /api/education/resources/:id
 */
const updateResource = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ status: 'error', message: 'Resource not found.' });
    }

    const updates = { ...req.body };
    if (updates.durationMinutes) updates.durationMinutes = parseInt(updates.durationMinutes, 10);
    if (updates.title) updates.title = updates.title.trim();

    // If new file attached in update
    if (req.file) {
      updates.fileUrl = `/uploads/education/${req.file.filename}`;
      updates.originalFileName = req.file.originalname;
      updates.fileSizeBytes = req.file.size;
      updates.mimeType = req.file.mimetype;
      const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
      updates.fileFormat = ext || 'pdf';
    }

    // If video URL passed
    if (updates.videoUrl && !updates.fileUrl) {
      updates.fileUrl = updates.videoUrl;
      const isYT = /youtu\.?be/i.test(updates.videoUrl);
      updates.fileFormat = isYT ? 'youtube' : 'video';
    }

    const updated = await LearningResource.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('course', 'title courseCode academicYear semester');

    res.status(200).json({
      status: 'ok',
      message: 'Resource updated successfully.',
      resource: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a learning resource / file / video tutorial
 * DELETE /api/education/resources/:id
 */
const deleteResource = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ status: 'error', message: 'Resource not found.' });
    }

    // Remove local file if it exists
    if (resource.fileUrl && resource.fileUrl.startsWith('/uploads/education/')) {
      const filename = path.basename(resource.fileUrl);
      const filePath = path.join(uploadDir, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.warn(`Could not delete file ${filePath}:`, e.message);
        }
      }
    }

    await LearningResource.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'ok',
      message: 'Resource deleted successfully.',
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
  updateResource,
  deleteResource,
  downloadResource,
  verifyResource,
};
