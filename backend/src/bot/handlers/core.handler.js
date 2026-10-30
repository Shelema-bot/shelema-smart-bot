const { Markup } = require('telegraf');
const config = require('../../config/env');
const User = require('../../models/User');
const { generateToken } = require('../../utils/telegramAuth');
const { getLanguageKeyboard } = require('../keyboards/language.keyboard');

/**
 * Handle /start command
 */
const startHandler = async (ctx) => {
  const user = ctx.user;
  const name = user ? user.fullName : (ctx.from?.first_name || 'Friend');
  const role = user?.role ? user.role.toUpperCase() : 'USER';

  // Mark in-bot session active
  if (ctx.session) {
    ctx.session.isAuthenticated = true;
    ctx.session.role = user ? user.role : 'user';
  }

  const welcomeText = [
    `👋 *Welcome, ${name}!*`,
    `🤖 *Shelema Smart Bot* is your AI-powered multilingual assistant for Ethiopian university education, direct support, community updates, and interactive forms.`,
    ``,
    `🛡️ *Session Status:* \`AUTHENTICATED (${role})\``,
    `🌐 *Active Language:* \`${user?.language || 'en'}\``,
    `\nSelect a section below to get started:`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🎓 CS Education Center', 'menu_edu'),
      Markup.button.callback('💬 Direct Support', 'menu_support'),
    ],
    [
      Markup.button.callback('📋 Dynamic Forms', 'menu_forms'),
      Markup.button.callback('👤 My Profile', 'menu_profile'),
    ],
    [
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
    [
      Markup.button.callback('🔗 Social Links', 'menu_social'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
  ]);

  await ctx.replyWithMarkdown(welcomeText, keyboard);
};

/**
 * Handle /register command
 */
const registerHandler = async (ctx) => {
  const u = ctx.user;
  if (!u) {
    return ctx.reply('⚠️ Unable to verify user registration. Please send /start to register.');
  }

  if (ctx.session) {
    ctx.session.isAuthenticated = true;
    ctx.session.userId = u._id;
    ctx.session.role = u.role;
  }

  const message = [
    `✅ *Registration Confirmed!*`,
    `Your Telegram account is successfully mapped in MongoDB Atlas:`,
    `━━━━━━━━━━━━━━━━━━━`,
    `👤 *Name:* ${u.fullName}`,
    `🏷️ *Username:* ${u.username ? '@' + u.username : 'Not set'}`,
    `🆔 *Telegram ID:* \`${u.telegramId}\``,
    `🛡️ *Role:* \`${u.role.toUpperCase()}\``,
    `🌐 *Language:* \`${u.language}\``,
    `━━━━━━━━━━━━━━━━━━━`,
    `\nUse the buttons below to open the main menu or change your language:`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🎛️ Open Main Menu', 'menu_main'),
      Markup.button.callback('🎓 CS Education', 'menu_edu'),
    ],
    [
      Markup.button.callback('🌐 Change Language', 'menu_language'),
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(message, keyboard);
};

/**
 * Handle /login command - grants authenticated in-bot session & Web Dashboard access token
 */
const loginHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Retrieve user or fallback to MongoDB lookup by Telegram ID
  let user = ctx.user;
  if (!user && ctx.from) {
    try {
      user = await User.findOne({ telegramId: String(ctx.from.id) });
    } catch (e) {}
  }

  if (!user) {
    const errorMsg = '⚠️ Your account could not be found. Please send /start to register.';
    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(errorMsg);
        return;
      } catch (e) {}
    }
    return ctx.reply(errorMsg);
  }

  // Set session state
  if (ctx.session) {
    ctx.session.isAuthenticated = true;
    ctx.session.userId = user._id;
    ctx.session.role = user.role;
    delete ctx.session.step;
  }

  const token = generateToken(user);
  const baseUrl =
    config.clientUrl && config.clientUrl !== '*'
      ? config.clientUrl
      : (config.telegram.webhookUrl
          ? config.telegram.webhookUrl.replace(/\/telegram-webhook\/?$/, '')
          : 'https://shelema-smart-bot.onrender.com');

  const cleanBaseUrl = baseUrl.replace(/\/$/, '');
  const loginUrl = `${cleanBaseUrl}?token=${token}`;

  const cleanName = (user.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
  const cleanUsername = (user.username || user.telegramId).replace(/[_*`\[\]]/g, ' ');

  const message = [
    `🔐 *Dashboard Login & Authentication*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `✅ *Account Status:* Verified in MongoDB Atlas`,
    `👤 *User:* ${cleanName} (@${cleanUsername})`,
    `🆔 *Telegram ID:* \`${user.telegramId}\``,
    `🛡️ *Role:* \`${user.role.toUpperCase()}\``,
    `⏱️ *Access Token:* Generated (Valid for 7 days)`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `Click the button below to launch the Web Dashboard with your secure session:`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.url('🚀 Launch Web Dashboard', loginUrl)],
    [
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      Markup.button.callback('🚪 Logout Session', 'auth_logout'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...keyboard,
      });
      return;
    } catch (e) {
      console.warn('⚠️ [Login] Could not edit message, falling back to new reply:', e.message);
    }
  }

  await ctx.replyWithMarkdown(message, {
    disable_web_page_preview: true,
    ...keyboard,
  });
};

/**
 * Handle /logout command - clears in-bot authenticated session
 */
const logoutHandler = async (ctx) => {
  if (ctx.session) {
    ctx.session.isAuthenticated = false;
    delete ctx.session.step;
  }

  const text = [
    `🚪 *Session Logged Out*`,
    `Your active in-bot authentication has been cleared.`,
    `You can log back in anytime using the button below or by typing \`/login\`.`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔐 Log In Again', 'auth_login'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle /menu command
 */
const menuHandler = async (ctx) => {
  const role = ctx.user?.role ? ctx.user.role.toUpperCase() : 'USER';
  const text = [
    `🎛️ *Shelema Smart Bot — Main Menu*`,
    `Active Role: \`${role}\` | Select an option below:`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🎓 CS Education Center', 'menu_edu'),
      Markup.button.callback('💬 Direct Support', 'menu_support'),
    ],
    [
      Markup.button.callback('📋 Dynamic Forms', 'menu_forms'),
      Markup.button.callback('👤 My Profile', 'menu_profile'),
    ],
    [
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
      Markup.button.callback('🌐 Language', 'menu_language'),
    ],
    [
      Markup.button.callback('🔗 Social Links', 'menu_social'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle /forms command
 */
const formsHandler = async (ctx) => {
  const text = [
    `📋 *Dynamic Form Center*`,
    ``,
    `No surveys or forms are currently pending your response.`,
    `Administrators can build, publish, and review form submissions through the React Administrator Dashboard.`,
    ``,
    `Would you like to explore other features?`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🎓 CS Education Center', 'menu_edu'),
      Markup.button.callback('💬 Contact Admin', 'menu_support'),
    ],
    [Markup.button.callback('⬅️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle auth_* inline callbacks
 */
const authActionHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data;
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  if (data === 'auth_login' || data === 'login' || data === 'dashboard_login') {
    return loginHandler(ctx);
  }
  if (data === 'auth_logout' || data === 'logout') {
    return logoutHandler(ctx);
  }
  if (data === 'auth_status') {
    return registerHandler(ctx);
  }

  return menuHandler(ctx);
};

/**
 * Handle menu_* inline button callbacks
 */
const menuActionHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data;
  try {
    await ctx.answerCbQuery();
  } catch (e) {}

  const { educationHandler } = require('./education.handler');
  const { supportCommandHandler, supportCancelHandler } = require('./messaging.handler');
  const profileHandler = require('./profile.handler');
  const socialHandler = require('./social.handler');
  const helpHandler = require('./help.handler');
  const { languageCommandHandler } = require('./language.handler');

  switch (data) {
    case 'menu_main':
      return menuHandler(ctx);
    case 'menu_edu':
      return educationHandler(ctx);
    case 'menu_support':
    case 'direct_support':
    case 'support':
    case 'support_start':
      return supportCommandHandler(ctx);
    case 'support_cancel':
      return supportCancelHandler(ctx);
    case 'menu_forms':
      return formsHandler(ctx);
    case 'menu_profile':
      return profileHandler(ctx);
    case 'menu_login':
    case 'auth_login':
    case 'dashboard_login':
      return loginHandler(ctx);
    case 'menu_register':
      return registerHandler(ctx);
    case 'menu_language':
      return languageCommandHandler(ctx);
    case 'menu_social':
      return socialHandler(ctx);
    case 'menu_help':
      return helpHandler(ctx);
    default:
      return menuHandler(ctx);
  }
};

module.exports = {
  startHandler,
  registerHandler,
  loginHandler,
  logoutHandler,
  menuHandler,
  formsHandler,
  authActionHandler,
  menuActionHandler,
};
