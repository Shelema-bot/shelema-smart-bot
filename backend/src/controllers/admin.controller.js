const path = require('path');
const User = require('../models/User');
const Form = require('../models/Form');
const FormSubmission = require('../models/FormSubmission');
const LearningResource = require('../models/education/LearningResource');
const Course = require('../models/education/Course');
const University = require('../models/education/University');
const Conversation = require('../models/messaging/Conversation');

/**
 * Get comprehensive administrator system statistics
 * GET /api/admin/stats
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalForms,
      totalSubmissions,
      totalResources,
      totalCourses,
      totalUniversities,
      openConversations,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'admin' }),
      Form.countDocuments(),
      FormSubmission.countDocuments(),
      LearningResource.countDocuments(),
      Course.countDocuments(),
      University.countDocuments(),
      Conversation.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    ]);

    res.status(200).json({
      status: 'ok',
      stats: {
        users: {
          total: totalUsers,
          admins: totalAdmins,
          students: totalUsers - totalAdmins,
        },
        forms: {
          total: totalForms,
          submissions: totalSubmissions,
        },
        education: {
          resources: totalResources,
          courses: totalCourses,
          universities: totalUniversities,
        },
        support: {
          openTickets: openConversations,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin direct file upload supporting CS Education Center
 * POST /api/admin/upload
 */
const uploadDocumentResource = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: 'No document file was uploaded. Ensure field name is "document".',
      });
    }

    const {
      title,
      description,
      courseId,
      documentType,
      provenanceType,
    } = req.body;

    const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
    const fileFormat = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt'].includes(ext) ? ext : 'pdf';
    const fileUrl = `/uploads/education/${req.file.filename}`;

    // Verify course if provided
    let course = null;
    let universityId = null;
    if (courseId) {
      course = await Course.findById(courseId);
      if (course) {
        universityId = course.university;
      }
    }

    if (!universityId) {
      const defaultUni = await University.findOne();
      if (defaultUni) universityId = defaultUni._id;
    }

    const resource = await LearningResource.create({
      title: (title || req.file.originalname).trim(),
      description: (description || `Admin uploaded material: ${req.file.originalname}`).trim(),
      course: course ? course._id : undefined,
      university: universityId,
      documentType: documentType || 'lecture_note',
      provenanceType: provenanceType || 'official_university',
      fileUrl,
      originalFileName: req.file.originalname,
      fileSizeBytes: req.file.size,
      fileFormat,
      mimeType: req.file.mimetype,
      uploadedBy: req.user ? req.user._id : undefined,
      verificationStatus: 'verified',
      verifiedAt: new Date(),
    });

    res.status(201).json({
      status: 'ok',
      message: 'Document uploaded and registered successfully in Learning Resources.',
      resource,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Promote a Telegram subscriber to Admin
 * POST /api/admin/promote
 */
const promoteUser = async (req, res, next) => {
  try {
    const { telegramId } = req.body;
    if (!telegramId) {
      return res.status(400).json({ status: 'error', message: 'telegramId is required.' });
    }

    const user = await User.findOne({ telegramId: String(telegramId) });
    if (!user) {
      return res.status(404).json({ status: 'error', message: `User with Telegram ID ${telegramId} not found.` });
    }

    user.role = 'admin';
    user.isAdmin = true;
    await user.save();

    res.status(200).json({
      status: 'ok',
      message: `User ${user.fullName} (${telegramId}) promoted to administrator.`,
      user: {
        id: user._id,
        telegramId: user.telegramId,
        fullName: user.fullName,
        role: user.role,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change customer / student role (Admin only)
 * PUT /api/admin/users/:identifier/role
 */
const changeUserRole = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { role } = req.body;

    if (!role || !['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid role. Valid roles are: user, moderator, admin.',
      });
    }

    let user = null;
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      user = await User.findById(identifier);
    }
    if (!user) {
      user = await User.findOne({
        $or: [
          { telegramId: identifier },
          { username: new RegExp(`^${identifier.replace(/^@/, '')}$`, 'i') },
          { email: identifier.toLowerCase() },
        ],
      });
    }

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: `User matching identifier ${identifier} not found.`,
      });
    }

    user.role = role;
    user.isAdmin = role === 'admin';
    await user.save();

    res.status(200).json({
      status: 'ok',
      message: `User role successfully changed to ${role}.`,
      user: {
        id: user._id,
        telegramId: user.telegramId,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle user block status (Admin only)
 * PUT /api/admin/users/:identifier/status
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const { isBlocked } = req.body;

    let user = null;
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      user = await User.findById(identifier);
    }
    if (!user) {
      user = await User.findOne({
        $or: [
          { telegramId: identifier },
          { username: new RegExp(`^${identifier.replace(/^@/, '')}$`, 'i') },
          { email: identifier.toLowerCase() },
        ],
      });
    }

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: `User matching identifier ${identifier} not found.`,
      });
    }

    user.isBlocked = typeof isBlocked === 'boolean' ? isBlocked : !user.isBlocked;
    await user.save();

    res.status(200).json({
      status: 'ok',
      message: `User status updated to ${user.isBlocked ? 'Blocked' : 'Active'}.`,
      user: {
        id: user._id,
        telegramId: user.telegramId,
        isBlocked: user.isBlocked,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  uploadDocumentResource,
  promoteUser,
  changeUserRole,
  toggleUserStatus,
};
