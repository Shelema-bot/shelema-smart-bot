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
      Markup.button.callback('📊 Check Result', 'menu_result'),
    ],
    [
      Markup.button.callback('⚽ Football Center', 'menu_football'),
      Markup.button.callback('📋 Dynamic Forms', 'menu_forms'),
    ],
    [
      Markup.button.callback('🤖 AI Assistant', 'menu_ai'),
      Markup.button.callback('💬 Direct Support', 'menu_support'),
    ],
    [
      Markup.button.callback('📞 Contact Admin', 'menu_contact'),
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
    ],
    [
      Markup.button.callback('👤 My Profile', 'menu_profile'),
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
    [
      Markup.button.callback('📢 Channels & Repos', 'menu_channels'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
  ]);

  await ctx.replyWithMarkdown(welcomeText, keyboard);
};

/**
 * Handle /register command
 */
const registerHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const telegramId = String(ctx.from?.id || '');
  if (!telegramId) {
    return ctx.reply('⚠️ Unable to verify your Telegram identity. Please try again.');
  }

  console.log(`📝 [Register] Processing registration for Telegram ID: ${telegramId} (@${ctx.from?.username || 'none'})`);

  try {
    let u = await User.findOne({ telegramId });

    if (!u) {
      const isOwnerAdmin =
        (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
        telegramId === '8324873349' ||
        (ctx.from?.username && ctx.from.username.toLowerCase() === 'shelemaagari');

      try {
        u = await User.create({
          telegramId,
          username: ctx.from?.username || '',
          firstName: ctx.from?.first_name || '',
          lastName: ctx.from?.last_name || '',
          role: isOwnerAdmin ? 'admin' : 'user',
          language: ['om', 'am'].includes(ctx.from?.language_code) ? ctx.from.language_code : 'en',
        });
        console.log(`✨ [Register] Created new user record in MongoDB: ${u.fullName} (${telegramId}) [${u.role}]`);
      } catch (createErr) {
        if (createErr.code === 11000) {
          u = await User.findOne({ telegramId });
        } else {
          throw createErr;
        }
      }
    } else {
      console.log(`ℹ️ [Register] Existing user confirmed in MongoDB: ${u.fullName} (${telegramId})`);
    }

    ctx.user = u;
    if (ctx.session) {
      ctx.session.isAuthenticated = true;
      ctx.session.userId = u._id;
      ctx.session.role = u.role;
      delete ctx.session.step;
    }

    const cleanName = (u.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
    const cleanUsername = (u.username || 'Not set').replace(/[_*`\[\]]/g, ' ');

    const message = [
      `✅ *Registration Confirmed!*`,
      `Your Telegram account is active in MongoDB Atlas:`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 *Name:* ${cleanName}`,
      `🏷️ *Username:* ${u.username ? '@' + cleanUsername : 'Not set'}`,
      `🆔 *Telegram ID:* \`${u.telegramId}\``,
      `🛡️ *Role:* \`${u.role.toUpperCase()}\``,
      `🌐 *Language:* \`${u.language}\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `You can now log into the Web Dashboard or open the Main Menu:`,
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
        Markup.button.callback('🎛️ Open Main Menu', 'menu_main'),
      ],
      [
        Markup.button.callback('🎓 CS Education', 'menu_edu'),
        Markup.button.callback('🌐 Change Language', 'menu_language'),
      ],
    ]);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(message, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }

    await ctx.replyWithMarkdown(message, keyboard);
  } catch (err) {
    console.error(`❌ [Register DB Error] Error registering user ${telegramId}:`, err.message || err);
    await ctx.reply('⚠️ Failed to complete registration in database. Please try again.');
  }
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

  const telegramId = String(ctx.from?.id || '');
  if (!telegramId) {
    return ctx.reply('⚠️ Unable to verify your Telegram identity. Please try again.');
  }

  console.log(`🔍 [Login] Initiating login verification for Telegram ID: ${telegramId} (@${ctx.from?.username || 'none'})`);

  // 1. Verify user in MongoDB Atlas
  let user = null;
  try {
    user = await User.findOne({ telegramId });
  } catch (dbErr) {
    console.error(`❌ [Login DB Error] Query failed for telegramId ${telegramId}:`, dbErr.message || dbErr);
    return ctx.reply('⚠️ Database error while verifying your account. Please try again later.');
  }

  // 2. If user is NOT registered, gracefully prompt them to create an account
  if (!user) {
    console.log(`ℹ️ [Login] Telegram ID ${telegramId} is not registered in MongoDB. Offering registration prompt.`);
    const notRegisteredMsg = [
      '⚠️ *Account Not Registered in MongoDB*',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      `No profile was found for your Telegram ID (\`${telegramId}\`).`,
      '',
      'You must register your profile before accessing the Web Dashboard or course materials.',
      'Registration is instant and links your Telegram ID automatically.',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');

    const registerKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('📝 Register Account Now', 'auth_register')],
      [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
    ]);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(notRegisteredMsg, {
          parse_mode: 'Markdown',
          ...registerKeyboard,
        });
        return;
      } catch (e) {
        console.warn('⚠️ [Login] Edit message text failed for unregistered prompt:', e.message);
      }
    }

    return await ctx.replyWithMarkdown(notRegisteredMsg, registerKeyboard);
  }

  // 3. User is verified -> Check Administrator Privileges
  const isUserAdmin = user.role === 'admin' || user.isAdmin === true;
  const cleanName = (user.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
  const cleanUsername = (user.username || user.telegramId).replace(/[_*`\[\]]/g, ' ');

  if (!isUserAdmin) {
    console.log(`⛔ [Login] Access denied for non-admin user ${user.fullName} (${user.telegramId})`);
    const unauthorizedMessage = [
      '⛔ *Access Restricted: Administrator Privileges Required*',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      'The React Web Dashboard is restricted exclusively to authorized administrators for managing dynamic forms, curriculum documents, and student inquiries.',
      '',
      `👤 *User:* ${cleanName} (@${cleanUsername})`,
      `🆔 *Telegram ID:* \`${user.telegramId}\``,
      `🛡️ *Assigned Role:* \`${user.role ? user.role.toUpperCase() : 'USER'}\``,
      '',
      'ℹ️ If you require administrative credentials, please contact the lead administrator below.',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');

    const unauthorizedKeyboard = Markup.inlineKeyboard([
      [Markup.button.callback('💬 Contact Administrator', 'menu_support')],
      [Markup.button.callback('🎛️ Open Main Menu', 'menu_main')],
    ]);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(unauthorizedMessage, {
          parse_mode: 'Markdown',
          ...unauthorizedKeyboard,
        });
        return;
      } catch (e) {}
    }

    return await ctx.replyWithMarkdown(unauthorizedMessage, unauthorizedKeyboard);
  }

  // 4. Admin verified -> Set in-bot session state
  ctx.user = user;
  if (ctx.session) {
    ctx.session.isAuthenticated = true;
    ctx.session.userId = user._id;
    ctx.session.role = user.role;
    delete ctx.session.step;
  }

  // 5. Generate secure JWT token
  let token;
  try {
    token = generateToken(user);
    console.log(`🔑 [Login] Generated JWT token for admin ${user.fullName} (${user.telegramId})`);
  } catch (tokenErr) {
    console.error(`❌ [Login Token Error] Token generation failed:`, tokenErr.message || tokenErr);
    return ctx.reply('⚠️ Failed to generate authentication token. Please contact an administrator.');
  }

  // 6. Determine Web Dashboard URL (Prioritize production domain over local)
  let baseUrl = 'https://shelema-smart-bot.onrender.com';
  if (config.telegram.webhookUrl && config.telegram.webhookUrl.startsWith('http')) {
    baseUrl = config.telegram.webhookUrl.replace(/\/telegram-webhook\/?$/, '');
  } else if (config.clientUrl && config.clientUrl !== '*' && !config.clientUrl.includes('localhost')) {
    baseUrl = config.clientUrl;
  } else if (config.clientUrl && config.env === 'development') {
    baseUrl = config.clientUrl;
  }

  const cleanBaseUrl = baseUrl.replace(/\/$/, '');
  const loginUrl = `${cleanBaseUrl}?token=${token}`;
  console.log(`🌐 [Login] Dashboard login URL constructed for user ${user.telegramId}`);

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

  try {
    await ctx.replyWithMarkdown(message, {
      disable_web_page_preview: true,
      ...keyboard,
    });
  } catch (replyErr) {
    console.warn('⚠️ [Login] replyWithMarkdown failed, falling back to plain text:', replyErr.message);
    const plainText = [
      '🔐 Dashboard Login & Authentication',
      '---------------------------------',
      `✅ Account Status: Verified in MongoDB Atlas`,
      `👤 User: ${cleanName} (@${cleanUsername})`,
      `🆔 Telegram ID: ${user.telegramId}`,
      `🛡️ Role: ${user.role.toUpperCase()}`,
      `⏱️ Access Token: Generated (Valid for 7 days)`,
      '---------------------------------',
      'Click the button below to launch the Web Dashboard with your secure session:',
    ].join('\n');

    await ctx.reply(plainText, keyboard);
  }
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
      Markup.button.callback('📊 Check Result', 'menu_result'),
    ],
    [
      Markup.button.callback('⚽ Football Center', 'menu_football'),
      Markup.button.callback('📋 Dynamic Forms', 'menu_forms'),
    ],
    [
      Markup.button.callback('🤖 AI Assistant', 'menu_ai'),
      Markup.button.callback('💬 Direct Support', 'menu_support'),
    ],
    [
      Markup.button.callback('📞 Contact Admin', 'menu_contact'),
      Markup.button.callback('🔐 Dashboard Login', 'auth_login'),
    ],
    [
      Markup.button.callback('👤 My Profile', 'menu_profile'),
      Markup.button.callback('🌐 Language', 'menu_language'),
    ],
    [
      Markup.button.callback('📢 Channels & Repos', 'menu_channels'),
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
 * Handle /forms command - delegates to dynamic form handler
 */
const formsHandler = async (ctx) => {
  const { formsHandler: dynamicFormsHandler } = require('./form.handler');
  return dynamicFormsHandler(ctx);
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
  if (data === 'auth_register' || data === 'register' || data === 'menu_register') {
    return registerHandler(ctx);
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
    case 'menu_result':
    case 'check_result':
    case 'result': {
      const { checkResultPromptHandler } = require('./result.handler');
      return checkResultPromptHandler(ctx);
    }
    case 'result_cancel': {
      const { resultCancelHandler } = require('./result.handler');
      return resultCancelHandler(ctx);
    }
    case 'menu_football':
    case 'football':
    case 'fb_menu': {
      const { footballMenuHandler } = require('./football.handler');
      return footballMenuHandler(ctx);
    }
    case 'menu_support':
    case 'direct_support':
    case 'support':
    case 'support_start':
      return supportCommandHandler(ctx);
    case 'support_cancel':
      return supportCancelHandler(ctx);
    case 'menu_ai':
    case 'ai': {
      const { aiCommandHandler } = require('./ai.handler');
      return aiCommandHandler(ctx);
    }
    case 'ai_cancel': {
      const { aiCancelHandler } = require('./ai.handler');
      return aiCancelHandler(ctx);
    }
    case 'menu_contact':
    case 'contact': {
      const { contactHandler } = require('./messaging.handler');
      return contactHandler(ctx);
    }
    case 'menu_channels':
    case 'channels':
    case 'menu_social': {
      const { channelsHandler } = require('./social.handler');
      return channelsHandler(ctx);
    }
    case 'menu_forms':
      return formsHandler(ctx);
    case 'menu_profile':
      return profileHandler(ctx);
    case 'menu_login':
    case 'auth_login':
    case 'dashboard_login':
      return loginHandler(ctx);
    case 'menu_register':
    case 'auth_register':
    case 'register':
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
