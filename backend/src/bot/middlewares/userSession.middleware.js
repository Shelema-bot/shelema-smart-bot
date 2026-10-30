const User = require('../../models/User');
const config = require('../../config/env');
const { getTranslation } = require('../../locales');

/**
 * Middleware to load or register Telegram user and inject translation helper
 */
const userSessionMiddleware = async (ctx, next) => {
  if (!ctx.from) return next();

  // Initialize session state if not set
  if (!ctx.session) {
    ctx.session = {};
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

    if (!user) {
      // Auto-register new Telegram user with MongoDB duplicate key protection
      try {
        user = await User.create({
          telegramId,
          username,
          firstName,
          lastName,
          role: isOwnerAdmin ? 'admin' : 'user',
          isAdmin: Boolean(isOwnerAdmin),
          language: ['om', 'am'].includes(ctx.from.language_code) ? ctx.from.language_code : 'en',
        });
        console.log(`✨ [Telegram] Registered new user: ${user.fullName} (@${user.username || user.telegramId})`);
      } catch (createErr) {
        if (createErr.code === 11000) {
          user = await User.findOne({ telegramId });
        } else {
          throw createErr;
        }
      }
    } else {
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
    }

    if (user && user.isBlocked) {
      return ctx.reply('⛔ Your account has been temporarily suspended.');
    }

    // Attach user to Telegraf context
    ctx.user = user;
    ctx.t = (key) => getTranslation(user.language, key);

    // Maintain in-bot authenticated session state
    ctx.session.userId = user ? user._id : null;
    ctx.session.telegramId = telegramId;
    ctx.session.role = user ? user.role : 'user';
    if (ctx.session.isAuthenticated === undefined) {
      ctx.session.isAuthenticated = true;
    }

    return next();
  } catch (error) {
    console.error(`❌ [Bot Middleware Error] User association error:`, error.message);
    return next();
  }
};

module.exports = userSessionMiddleware;
