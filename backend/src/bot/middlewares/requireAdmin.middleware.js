const User = require('../../models/User');
const config = require('../../config/env');
const { logET, formatDateET } = require('../../utils/timeLogger');

/**
 * Strict Administrator-Only Middleware for Telegram Commands & Callbacks
 * Checks if the requesting user has role === 'admin' or matches the designated owner profile
 */
const requireAdmin = async (ctx, next) => {
  const telegramId = String(ctx.from?.id || '');
  const username = (ctx.from?.username || '').toLowerCase();

  // 1. Check session / context user
  if (ctx.user && (ctx.user.role === 'admin' || ctx.user.isAdmin === true)) {
    return next();
  }

  // 2. Check designated owner profile from config or static admin telegram ID
  const isDesignatedOwner =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username === 'shelemaagari';

  if (isDesignatedOwner) {
    return next();
  }

  // 3. Query MongoDB for active administrator record
  if (telegramId) {
    try {
      const dbUser = await User.findOne({ telegramId });
      if (dbUser && (dbUser.role === 'admin' || dbUser.isAdmin === true)) {
        ctx.user = dbUser;
        return next();
      }
    } catch (err) {
      console.error('❌ [requireAdmin Middleware Error]:', err.message);
    }
  }

  // User is not an administrator -> Block execution entirely
  logET('ACCESS_DENIED', `Non-admin user ${telegramId} (@${username || 'none'}) attempted admin-locked command at ${formatDateET(new Date())}`);

  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('⚠️ Access restricted. Administrators only.', { show_alert: true });
    } catch (e) {}
  }

  const blockedMsg = '⚠️ Access restricted. This command is restricted to administrators only.';

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(blockedMsg);
    } catch (e) {}
  }

  return await ctx.reply(blockedMsg);
};

module.exports = requireAdmin;
