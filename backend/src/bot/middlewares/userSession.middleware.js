const User = require('../../models/User');
const config = require('../../config/env');
const { getTranslation } = require('../../locales');

/**
 * Middleware to load or register Telegram user and inject translation helper
 */
const userSessionMiddleware = async (ctx, next) => {
  if (!ctx.from) return next();

  const telegramId = String(ctx.from.id);
  const isAdmin = config.auth.adminTelegramId && config.auth.adminTelegramId === telegramId;

  try {
    let user = await User.findOne({ telegramId });

    if (!user) {
      // Auto-register new Telegram user
      user = await User.create({
        telegramId,
        username: ctx.from.username || '',
        firstName: ctx.from.first_name || '',
        lastName: ctx.from.last_name || '',
        role: isAdmin ? 'admin' : 'user',
        language: ['om', 'am'].includes(ctx.from.language_code) ? ctx.from.language_code : 'en',
      });
      console.log(`✨ [Telegram] Registered new user: ${user.fullName} (@${user.username || user.telegramId})`);
    } else {
      // Update activity & profile if changed
      let hasChanged = false;
      if (ctx.from.username && ctx.from.username !== user.username) {
        user.username = ctx.from.username;
        hasChanged = true;
      }
      if (ctx.from.first_name && ctx.from.first_name !== user.firstName) {
        user.firstName = ctx.from.first_name;
        hasChanged = true;
      }
      if (ctx.from.last_name && ctx.from.last_name !== user.lastName) {
        user.lastName = ctx.from.last_name;
        hasChanged = true;
      }
      if (isAdmin && user.role !== 'admin') {
        user.role = 'admin';
        hasChanged = true;
      }

      user.lastActiveAt = new Date();
      if (hasChanged) {
        await user.save();
      }
    }

    if (user.isBlocked) {
      return ctx.reply('⛔ Your account has been temporarily suspended.');
    }

    // Attach to context
    ctx.user = user;
    ctx.t = (key) => getTranslation(user.language, key);

    return next();
  } catch (error) {
    console.error(`❌ [Bot Middleware Error]`, error);
    return next();
  }
};

module.exports = userSessionMiddleware;
