const { Markup } = require('telegraf');
const { formatDateET } = require('../../utils/timeLogger');

/**
 * Authentication Gate Middleware
 * Requires every person to Login or Register before accessing protected bot features
 */
const authGateMiddleware = async (ctx, next) => {
  // Ignore channel posts or broadcast channels where bot cannot reply without admin rights
  if (ctx.channelPost || ctx.chat?.type === 'channel') {
    return;
  }

  // If user is already authenticated in this session, grant full access
  if (ctx.session?.isAuthenticated) {
    return next();
  }

  // Allow text input if the user is currently completing conversational email & password login
  if (
    ctx.session?.step === 'awaiting_login_email' ||
    ctx.session?.step === 'awaiting_login_password'
  ) {
    return next();
  }

  const rawText = ctx.message?.text?.trim() || '';

  // 1. Whitelisted public commands allowed before login/register
  if (rawText.startsWith('/')) {
    const cmd = rawText.split(/\s+/)[0].toLowerCase().replace(/@\w+$/, '');
    const allowedCommands = [
      '/start',
      '/login',
      '/register',
      '/logout',
      '/language',
      '/lang',
      '/help',
      '/channels',
      '/channel',
      '/social',
      '/cancel',
    ];
    if (allowedCommands.includes(cmd)) {
      return next();
    }
  }

  // 2. Whitelisted public callbacks allowed before login/register
  if (ctx.callbackQuery) {
    const data = ctx.callbackQuery.data || '';
    const allowedCallbacks = [
      'auth_login',
      'auth_login_credentials',
      'auth_login_quick',
      'auth_cancel',
      'login',
      'menu_login',
      'dashboard_login',
      'auth_register',
      'register',
      'menu_register',
      'auth_logout',
      'logout',
      'menu_language',
      'menu_help',
      'menu_channels',
      'menu_social',
      'channels',
      'social',
      'help',
      'ai_cancel',
      'support_cancel',
      'result_cancel',
    ];

    if (allowedCallbacks.includes(data) || data.startsWith('lang_')) {
      return next();
    }
  }

  // 3. Whitelisted button text patterns allowed before login/register
  if (rawText) {
    const allowedPatterns = [
      /^(🔐\s*)?dashboard\s*login$/i,
      /^(🔐\s*)?login$/i,
      /^(📝\s*)?register(\s*account)?$/i,
      /^(🌐\s*)?(change\s*)?language$/i,
      /^(📖\s*)?help(\s*guide)?$/i,
      /^(📢\s*)?channels?(\s*(&|and)?\s*repos?)?$/i,
      /^(🔗\s*)?social(\s*links)?$/i,
      /^(❌\s*)?cancel$/i,
    ];

    if (allowedPatterns.some((pattern) => pattern.test(rawText))) {
      return next();
    }
  }

  // User is not authenticated -> Answer callback query if applicable to avoid loading spinner
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('🔒 Authentication required: Please login or register');
    } catch (e) {}
  }

  const promptText = [
    '🔒 *Access Restricted: Authentication Required*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    `🕒 *System Time (ET):* \`${formatDateET(new Date())}\``,
    'Welcome to *Shelema Smart Bot*!',
    'You must *Log In* or *Register* before accessing this section or interacting with the AI Assistant.',
    '',
    '• *Already have an account?* Click *🔐 Log In*',
    '• *New student?* Click *📝 Register Account* (instant registration)',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔐 Log In', 'auth_login'),
      Markup.button.callback('📝 Register Account', 'auth_register'),
    ],
    [
      Markup.button.callback('🌐 Change Language', 'menu_language'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(promptText, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(promptText, keyboard);
};

module.exports = authGateMiddleware;
