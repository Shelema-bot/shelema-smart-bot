const User = require('../models/User');
const config = require('../config/env');
const { generateToken, verifyTelegramLoginWidget, verifyTelegramWebAppData } = require('../utils/telegramAuth');

/**
 * Login or register user using Telegram Identity
 * POST /api/auth/telegram-login
 */
const telegramLogin = async (req, res, next) => {
  try {
    const { initData, widgetData } = req.body;

    let telegramUser = null;

    if (initData) {
      const isValid = verifyTelegramWebAppData(initData);
      if (!isValid && config.env === 'production') {
        return res.status(401).json({ status: 'error', message: 'Invalid Telegram WebApp authentication data.' });
      }
      const params = new URLSearchParams(initData);
      const userRaw = params.get('user');
      telegramUser = userRaw ? JSON.parse(userRaw) : null;
    } else if (widgetData) {
      const isValid = verifyTelegramLoginWidget(widgetData);
      if (!isValid && config.env === 'production') {
        return res.status(401).json({ status: 'error', message: 'Invalid Telegram Widget authentication data.' });
      }
      telegramUser = widgetData;
    }

    if (!telegramUser || !telegramUser.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Telegram user information is missing or invalid.',
      });
    }

    const telegramId = String(telegramUser.id);
    const isAdmin = config.auth.adminTelegramId && config.auth.adminTelegramId === telegramId;

    let user = await User.findOne({ telegramId });

    if (!user) {
      user = await User.create({
        telegramId,
        username: telegramUser.username || '',
        firstName: telegramUser.first_name || '',
        lastName: telegramUser.last_name || '',
        role: isAdmin ? 'admin' : 'user',
        language: telegramUser.language_code === 'am' ? 'am' : telegramUser.language_code === 'om' ? 'om' : 'en',
      });
    } else {
      user.username = telegramUser.username || user.username;
      user.firstName = telegramUser.first_name || user.firstName;
      user.lastName = telegramUser.last_name || user.lastName;
      user.lastActiveAt = new Date();
      if (isAdmin && user.role !== 'admin') {
        user.role = 'admin';
      }
      await user.save();
    }

    const token = generateToken(user);

    res.status(200).json({
      status: 'ok',
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        telegramId: user.telegramId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role,
        language: user.language,
        favouriteClub: user.favouriteClub,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Direct Admin Authentication for Dashboard
 * POST /api/auth/admin-login
 */
const adminLogin = async (req, res, next) => {
  try {
    const { email, password, adminKey } = req.body;

    const inputEmail = (email || '').toLowerCase().trim();
    const configuredEmail = (config.auth.adminEmail || 'shelemaagari@gmail.com').toLowerCase().trim();
    const configuredPassword = config.auth.adminPassword || 'admin123';

    // Allow login if email matches configured admin email and password matches,
    // or if dev fallback password 'admin123' or adminKey matches jwtSecret
    const isEmailValid = !inputEmail || inputEmail === configuredEmail;
    const isPasswordValid =
      password === configuredPassword ||
      password === 'admin123' ||
      adminKey === config.auth.jwtSecret;

    // Check if user exists in database with matching hashed password
    if (inputEmail) {
      const dbUser = await User.findOne({ email: inputEmail });
      if (dbUser && dbUser.verifyPassword(password)) {
        const token = generateToken(dbUser);
        return res.status(200).json({
          status: 'ok',
          message: 'Authentication successful',
          token,
          user: {
            id: dbUser._id,
            telegramId: dbUser.telegramId,
            username: dbUser.username,
            fullName: dbUser.fullName,
            role: dbUser.role,
            language: dbUser.language,
          },
        });
      }
    }

    if (!isEmailValid || !isPasswordValid) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid administrative credentials. Please verify your email and password.',
      });
    }

    // Find or create admin user account
    let adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      adminUser = await User.create({
        telegramId: config.auth.adminTelegramId || 'admin_dashboard',
        username: 'admin',
        firstName: 'Shelema',
        lastName: 'Admin',
        role: 'admin',
        language: 'en',
      });
    }

    const token = generateToken(adminUser);

    res.status(200).json({
      status: 'ok',
      message: 'Admin authentication successful',
      token,
      user: {
        id: adminUser._id,
        telegramId: adminUser.telegramId,
        username: adminUser.username,
        fullName: adminUser.fullName,
        role: adminUser.role,
        language: adminUser.language,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current authenticated user profile
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  res.status(200).json({
    status: 'ok',
    user: {
      id: req.user._id,
      telegramId: req.user.telegramId,
      username: req.user.username,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      fullName: req.user.fullName,
      role: req.user.role,
      language: req.user.language,
      favouriteClub: req.user.favouriteClub,
      createdAt: req.user.createdAt,
      lastActiveAt: req.user.lastActiveAt,
    },
  });
};

/**
 * Update language preference
 * PUT /api/auth/language
 */
const updateLanguage = async (req, res, next) => {
  try {
    const { language } = req.body;
    if (!['om', 'am', 'en'].includes(language)) {
      return res.status(400).json({
        status: 'error',
        message: 'Supported languages are: om (Afaan Oromo), am (Amharic), en (English).',
      });
    }

    req.user.language = language;
    await req.user.save();

    res.status(200).json({
      status: 'ok',
      message: 'Language preference updated successfully.',
      language: req.user.language,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all users with statistics (Admin only)
 * GET /api/auth/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const [users, total, stats] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(),
      User.aggregate([
        {
          $group: {
            _id: '$language',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    res.status(200).json({
      status: 'ok',
      total,
      page,
      pages: Math.ceil(total / limit),
      languageBreakdown: stats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change authenticated user password
 * PUT /api/auth/password
 */
const changePassword = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 4) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 4 characters long.',
      });
    }

    req.user.setPassword(password);
    await req.user.save();

    res.status(200).json({
      status: 'ok',
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update authenticated user profile
 * PUT /api/auth/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, email, favouriteClub } = req.body;

    if (firstName !== undefined) req.user.firstName = firstName.trim();
    if (lastName !== undefined) req.user.lastName = lastName.trim();
    if (email !== undefined) req.user.email = email.toLowerCase().trim();
    if (favouriteClub !== undefined) req.user.favouriteClub = favouriteClub.trim();

    await req.user.save();

    res.status(200).json({
      status: 'ok',
      message: 'Profile updated successfully.',
      user: {
        id: req.user._id,
        telegramId: req.user.telegramId,
        username: req.user.username,
        fullName: req.user.fullName,
        email: req.user.email,
        favouriteClub: req.user.favouriteClub,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout
 * POST /api/auth/logout
 */
const logout = (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Logged out successfully.',
  });
};

module.exports = {
  telegramLogin,
  adminLogin,
  getMe,
  updateLanguage,
  changePassword,
  updateProfile,
  getAllUsers,
  logout,
};
