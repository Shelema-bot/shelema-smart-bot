const { Markup } = require('telegraf');
const config = require('../../config/env');
const { generateToken } = require('../../utils/telegramAuth');
const { getLanguageKeyboard } = require('../keyboards/language.keyboard');

/**
 * Handle /start command
 */
const startHandler = async (ctx) => {
  const user = ctx.user;
  const name = user ? user.fullName : (ctx.from?.first_name || 'Friend');
  const role = user?.role ? user.role.toUpperCase() : 'USER';

  const welcomeText = [
    `👋 *Welcome, ${name}!*`,
    `🤖 *Shelema Smart Bot* is your AI-powered multilingual assistant for Ethiopian university education, direct support, community updates, and interactive forms.`,
    ``,
    `🛡️ *Account Status:* \`${role}\` | 🌐 *Language:* \`${user?.language || 'en'}\``,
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
      Markup.button.callback('🔐 Dashboard Login', 'menu_login'),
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

  const message = [
    `✅ *Registration Confirmed!*`,
    `You are registered in Shelema Smart Bot:`,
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
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
  ]);

  await ctx.replyWithMarkdown(message, keyboard);
};

/**
 * Handle /login command - generates secure Web Dashboard access token
 */
const loginHandler = async (ctx) => {
  const user = ctx.user;
  if (!user) {
    return ctx.reply('⚠️ Please send /start first to initialize your session.');
  }

  const token = generateToken(user);
  const baseUrl =
    config.clientUrl && config.clientUrl !== '*'
      ? config.clientUrl
      : (config.telegram.webhookUrl
          ? config.telegram.webhookUrl.replace(/\/telegram-webhook\/?$/, '')
          : 'https://shelema-smart-bot.onrender.com');

  const loginUrl = `${baseUrl}?token=${token}`;

  const message = [
    `🔐 *Web Dashboard Access*`,
    ``,
    `You can log into the React Administrator & Student Dashboard using your secure Telegram identity.`,
    ``,
    `👤 *User:* ${user.fullName} (\`${user.role.toUpperCase()}\`)`,
    `📧 *Admin Email:* \`${config.auth.adminEmail}\``,
    `⏱️ *Session Token:* Valid for 7 days`,
    ``,
    `Click below to open the dashboard:`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.url('🚀 Open Web Dashboard', loginUrl)],
    [Markup.button.callback('⬅️ Main Menu', 'menu_main')],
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
 * Handle /menu command
 */
const menuHandler = async (ctx) => {
  const text = [
    `🎛️ *Shelema Smart Bot — Main Menu*`,
    `Choose any service or feature from the menu below:`,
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
      Markup.button.callback('🔐 Dashboard Login', 'menu_login'),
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
 * Handle menu_* inline button callbacks
 */
const menuActionHandler = async (ctx) => {
  const data = ctx.callbackQuery.data;

  // Always answer the callback query immediately to avoid timeouts
  await ctx.answerCbQuery();

  // Lazy require other handlers to prevent circular dependencies
  const { educationHandler } = require('./education.handler');
  const { supportCommandHandler } = require('./messaging.handler');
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
      return supportCommandHandler(ctx);
    case 'menu_forms':
      return formsHandler(ctx);
    case 'menu_profile':
      return profileHandler(ctx);
    case 'menu_login':
      return loginHandler(ctx);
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
  menuHandler,
  formsHandler,
  menuActionHandler,
};
