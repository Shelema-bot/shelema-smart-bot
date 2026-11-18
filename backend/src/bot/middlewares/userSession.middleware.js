const User = require('../../models/User');
const Session = require('../../models/Session');
const config = require('../../config/env');
const { getTranslation } = require('../../locales');

/**
 * Middleware to load Telegram user and initialize session state
 */
const userSessionMiddleware = async (ctx, next) => {
  if (!ctx.from) return next();

  // Initialize session state if not set
  if (!ctx.session) {
    ctx.session = {};
  }

  // Ensure default authentication state is tracked
  if (ctx.session.isAuthenticated === undefined) {
    ctx.session.isAuthenticated = false;
  }

  const telegramId = String(ctx.from.id);
  const username = ctx.from.username || '';
  const firstName = ctx.from.first_name || '';
  const lastName = ctx.from.last_name || '';

  // Determine admin privileges
  const isOwnerAdmin =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username.toLowerCase() === 'shelemaagari';

  try {
    let user = await User.findOne({ telegramId });

    if (user) {
      // Synchronize profile updates & admin role
      let hasChanged = false;
      if (username && username !== user.username) {
        user.username = username;
        hasChanged = true;
      }
      if (firstName && firstName !== user.firstName) {
        user.firstName = firstName;
        hasChanged = true;
      }
      if (lastName && lastName !== user.lastName) {
        user.lastName = lastName;
        hasChanged = true;
      }
      if (isOwnerAdmin && (user.role !== 'admin' || !user.isAdmin)) {
        user.role = 'admin';
        user.isAdmin = true;
        hasChanged = true;
        console.log(`👑 [Telegram] Promoted user @${username || telegramId} to ADMIN`);
      }

      user.lastActiveAt = new Date();
      if (hasChanged) {
        await user.save();
      }

      // Attach user to context
      ctx.user = user;
      ctx.session.userId = user._id;
      ctx.session.telegramId = telegramId;
      ctx.session.role = user.role;
      ctx.t = (key, params) => getTranslation(user.language, key, params);

      // Verify active session record in MongoDB
      if (!ctx.session.isAuthenticated) {
        if (isOwnerAdmin && !ctx.session.isLoggedOut) {
          ctx.session.isAuthenticated = true;
        } else if (!ctx.session.isLoggedOut) {
          const activeDbSession = await Session.getActiveSession(telegramId);
          if (activeDbSession && activeDbSession.userId) {
            ctx.session.isAuthenticated = true;
            ctx.session.role = activeDbSession.role;
            ctx.session.activeSessionId = activeDbSession._id;
          }
        }
      }
    } else {
      ctx.user = null;
      ctx.session.userId = null;
      ctx.session.telegramId = telegramId;
      ctx.session.role = 'user';
      ctx.session.isAuthenticated = false;
      ctx.t = (key, params) => getTranslation(ctx.from?.language_code || 'en', key, params);
    }

    if (user && user.isBlocked) {
      return ctx.reply('⛔ Your account has been temporarily suspended.');
    }

    return next();
  } catch (error) {
    console.error(`❌ [Bot Middleware Error] User association error:`, error.message);
    return next();
  }
};

module.exports = userSessionMiddleware;
