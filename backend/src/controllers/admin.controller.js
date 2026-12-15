const path = require('path');
const config = require('../config/env');
const User = require('../models/User');
const Form = require('../models/Form');
const FormSubmission = require('../models/FormSubmission');
const LearningResource = require('../models/education/LearningResource');
const Course = require('../models/education/Course');
const University = require('../models/education/University');
const Conversation = require('../models/messaging/Conversation');
const SystemSetting = require('../models/SystemSetting');
const BusinessConnection = require('../models/BusinessConnection');
const aiTutorService = require('../services/aiTutor.service');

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

/**
 * Create a new user from Admin Dashboard
 * POST /api/admin/users
 */
const createUserByAdmin = async (req, res, next) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      username,
      telegramId,
      role = 'user',
      language = 'en',
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email and password (min 4 characters) are required.',
      });
    }
    if (String(password).length < 4) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 4 characters long.',
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({
        status: 'error',
        message: `A user with email "${cleanEmail}" already exists.`,
      });
    }

    const validRole = ['user', 'moderator', 'admin'].includes(role) ? role : 'user';
    const validLang = ['en', 'om', 'am'].includes(language) ? language : 'en';
    const assignedTelegramId = telegramId?.trim() || `web_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const user = new User({
      telegramId: assignedTelegramId,
      email: cleanEmail,
      firstName: (firstName || cleanEmail.split('@')[0]).trim(),
      lastName: (lastName || '').trim(),
      username: (username || cleanEmail.split('@')[0]).trim(),
      role: validRole,
      isAdmin: validRole === 'admin',
      language: validLang,
    });
    user.setPassword(password);
    await user.save();

    res.status(201).json({
      status: 'ok',
      message: `User "${user.fullName}" registered successfully.`,
      user: {
        _id: user._id,
        telegramId: user.telegramId,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role,
        isAdmin: user.isAdmin,
        language: user.language,
        isBlocked: user.isBlocked,
        lastActiveAt: user.lastActiveAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get global system settings & safe runtime status
 * GET /api/admin/settings
 */
const getSystemSettings = async (req, res, next) => {
  try {
    const [settings, businessConnections] = await Promise.all([
      SystemSetting.getGlobalSettings(),
      BusinessConnection.find()
        .select(
          'connectionId ownerTelegramId ownerUsername ownerFirstName ownerLastName isEnabled canReply autoReplyEnabled totalMessagesReceived totalRepliesSent lastActivityAt lastError connectedAt disconnectedAt'
        )
        .sort({ updatedAt: -1 })
        .lean(),
    ]);
    res.status(200).json({
      status: 'ok',
      settings,
      businessConnections,
      runtime: {
        environment: config.env,
        botTokenConfigured: Boolean(config.telegram.botToken),
        webhookUrl: config.telegram.webhookUrl || '',
        connectionMode: config.telegram.webhookUrl ? 'webhook' : 'polling',
        businessEnvEnabled: config.telegram.business?.enabled !== false,
        geminiConfigured: Boolean(config.ai.geminiApiKey),
        geminiModel: aiTutorService.modelName || config.ai.geminiModel,
        openaiConfigured: Boolean(config.ai.openaiApiKey),
        openaiModel: config.ai.openaiModel,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update global system settings
 * PUT /api/admin/settings
 */
const updateSystemSettings = async (req, res, next) => {
  try {
    const settings = await SystemSetting.getGlobalSettings();
    const {
      defaultLanguage,
      aiProvider,
      displayTimezone,
      maintenanceMode,
      businessAutoReply,
      socialLinks,
    } = req.body;

    if (defaultLanguage && ['en', 'om', 'am'].includes(defaultLanguage)) {
      settings.defaultLanguage = defaultLanguage;
    }
    if (aiProvider && ['gemini', 'openai'].includes(aiProvider)) {
      settings.aiProvider = aiProvider;
    }
    if (typeof displayTimezone === 'string' && displayTimezone.trim()) {
      settings.displayTimezone = displayTimezone.trim();
    }
    if (typeof maintenanceMode === 'boolean') {
      settings.maintenanceMode = maintenanceMode;
    }
    if (businessAutoReply && typeof businessAutoReply === 'object') {
      if (!settings.businessAutoReply) settings.businessAutoReply = {};
      if (typeof businessAutoReply.enabled === 'boolean') {
        settings.businessAutoReply.enabled = businessAutoReply.enabled;
      }
      if (
        typeof businessAutoReply.ownerPresence === 'string' &&
        ['auto', 'online', 'offline'].includes(businessAutoReply.ownerPresence)
      ) {
        settings.businessAutoReply.ownerPresence = businessAutoReply.ownerPresence;
      }
      if (typeof businessAutoReply.ownerName === 'string' && businessAutoReply.ownerName.trim()) {
        settings.businessAutoReply.ownerName = businessAutoReply.ownerName.trim().slice(0, 80);
      }
      if (typeof businessAutoReply.personality === 'string') {
        settings.businessAutoReply.personality = businessAutoReply.personality.trim().slice(0, 500);
      }
      if (typeof businessAutoReply.customInstructions === 'string') {
        settings.businessAutoReply.customInstructions = businessAutoReply.customInstructions.trim().slice(0, 2000);
      }
      if (businessAutoReply.cooldownSeconds !== undefined) {
        const cd = Number(businessAutoReply.cooldownSeconds);
        if (!Number.isNaN(cd) && cd >= 0 && cd <= 300) {
          settings.businessAutoReply.cooldownSeconds = cd;
        }
      }
      if (businessAutoReply.replyDelaySeconds !== undefined) {
        const delay = Number(businessAutoReply.replyDelaySeconds);
        if (!Number.isNaN(delay) && delay >= 0 && delay <= 3600) {
          settings.businessAutoReply.replyDelaySeconds = delay;
        }
      }
      if (businessAutoReply.maxRepliesPerMinute !== undefined) {
        const rpm = Number(businessAutoReply.maxRepliesPerMinute);
        if (!Number.isNaN(rpm) && rpm >= 1 && rpm <= 60) {
          settings.businessAutoReply.maxRepliesPerMinute = rpm;
        }
      }
    }
    if (socialLinks && typeof socialLinks === 'object') {
      const allowedKeys = [
        'portfolioUrl',
        'githubUrl',
        'botRepoUrl',
        'telegramChannelUrl',
        'communityUrl',
        'csExitExamUrl',
        'tiktokUrl',
        'facebookUrl',
        'linkedinUrl',
        'youtubeUrl',
      ];
      allowedKeys.forEach((key) => {
        if (typeof socialLinks[key] === 'string') {
          settings.socialLinks[key] = socialLinks[key].trim();
        }
      });
    }

    if (req.user) {
      settings.updatedBy = req.user._id;
    }
    await settings.save();

    res.status(200).json({
      status: 'ok',
      message: 'System settings saved successfully.',
      settings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * AI Content & Announcement Drafter for Admins
 * POST /api/admin/ai/draft
 */
const draftAiContent = async (req, res, next) => {
  try {
    const { prompt, tone = 'professional', contentType = 'announcement', language = 'en' } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ status: 'error', message: 'Prompt is required.' });
    }

    const langLabel = language === 'om' ? 'Afaan Oromo' : language === 'am' ? 'Amharic' : 'English';
    const fullQuery = [
      `Draft a ${tone} Telegram ${contentType} in ${langLabel}.`,
      `Format it cleanly with Telegram Markdown (*bold*, _italic_, bullet points) and relevant emojis.`,
      `Topic / Instructions: ${prompt.trim()}`,
    ].join('\n');

    const result = await aiTutorService.askTutor({
      query: fullQuery,
      language,
    });

    res.status(200).json({
      status: 'ok',
      draft: result.answer,
      modelUsed: result.modelUsed || aiTutorService.modelName,
      language,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Telegram Business connections and auto-reply settings
 * GET /api/admin/business
 */
const getBusinessStatus = async (req, res, next) => {
  try {
    const [settings, connections] = await Promise.all([
      SystemSetting.getGlobalSettings(),
      BusinessConnection.find()
        .select(
          'connectionId ownerTelegramId ownerUsername ownerFirstName ownerLastName isEnabled canReply autoReplyEnabled totalMessagesReceived totalRepliesSent lastActivityAt lastError connectedAt disconnectedAt'
        )
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    res.status(200).json({
      status: 'ok',
      envEnabled: config.telegram.business?.enabled !== false,
      businessAutoReply: settings.businessAutoReply,
      connections,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle per-connection auto-reply state
 * PATCH /api/admin/business/connections/:connectionId
 */
const updateBusinessConnection = async (req, res, next) => {
  try {
    const { connectionId } = req.params;
    const { autoReplyEnabled } = req.body;

    const conn = await BusinessConnection.findOne({ connectionId });
    if (!conn) {
      return res.status(404).json({ status: 'error', message: 'Business connection not found.' });
    }

    if (typeof autoReplyEnabled === 'boolean') {
      conn.autoReplyEnabled = autoReplyEnabled;
      await conn.save();
    }

    res.status(200).json({
      status: 'ok',
      message: `Business connection auto-reply ${conn.autoReplyEnabled ? 'enabled' : 'paused'}.`,
      connection: conn,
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
  createUserByAdmin,
  getSystemSettings,
  updateSystemSettings,
  getBusinessStatus,
  updateBusinessConnection,
  draftAiContent,
};
