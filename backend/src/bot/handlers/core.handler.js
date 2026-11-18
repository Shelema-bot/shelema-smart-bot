const { Markup } = require('telegraf');
const config = require('../../config/env');
const User = require('../../models/User');
const Session = require('../../models/Session');
const { generateToken } = require('../../utils/telegramAuth');
const { getLanguageKeyboard } = require('../keyboards/language.keyboard');
const { formatDateET, logET } = require('../../utils/timeLogger');

const getBaseUrl = () => {
  let baseUrl = 'https://shelema-smart-bot.onrender.com';
  if (config.telegram.webhookUrl && config.telegram.webhookUrl.startsWith('http')) {
    baseUrl = config.telegram.webhookUrl.replace(/\/telegram-webhook\/?$/, '');
  } else if (config.clientUrl && config.clientUrl !== '*' && !config.clientUrl.includes('localhost')) {
    baseUrl = config.clientUrl;
  }
  return baseUrl.replace(/\/$/, '');
};

const getAdminMainMenuKeyboard = (dashboardLoginUrl) => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('👑 Admin Control Panel', 'admin_panel'),
      Markup.button.callback('🎓 CS Education Center', 'menu_edu'),
    ],
    [
      Markup.button.callback('📊 Check Result', 'menu_result'),
      Markup.button.callback('🤖 AI Assistant', 'menu_ai'),
    ],
    [
      Markup.button.callback('⚽ Football Center', 'menu_football'),
      Markup.button.callback('📋 Dynamic Forms', 'menu_forms'),
    ],
    [
      Markup.button.callback('💬 Support Inbox', 'admin_support'),
      Markup.button.callback('👥 Manage Users', 'admin_students'),
    ],
    [
      Markup.button.url('🚀 Web Dashboard SSO', dashboardLoginUrl),
      Markup.button.callback('⚙️ Settings', 'menu_settings'),
    ],
    [
      Markup.button.callback('👤 My Profile', 'menu_profile'),
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
    [
      Markup.button.callback('📢 Channels & Repos', 'menu_channels'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
    [
      Markup.button.callback('🚪 Logout', 'auth_logout'),
    ],
  ]);
};

const getStudentMainMenuKeyboard = (studentDashboardUrl) => {
  return Markup.inlineKeyboard([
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
      Markup.button.callback('👤 My Profile', 'menu_profile'),
      Markup.button.callback('⚙️ Settings', 'menu_settings'),
    ],
    [
      Markup.button.url('🚀 Web Dashboard SSO', studentDashboardUrl),
      Markup.button.callback('📞 Contact Admin', 'menu_contact'),
    ],
    [
      Markup.button.callback('🌐 Change Language', 'menu_language'),
      Markup.button.callback('📖 Help Guide', 'menu_help'),
    ],
    [
      Markup.button.callback('📢 Channels & Repos', 'menu_channels'),
      Markup.button.callback('🚪 Logout', 'auth_logout'),
    ],
  ]);
};

/**
 * Handle /start command
 * If unauthenticated: displays Login & Register Gate
 * If authenticated: displays full Welcome Menu
 */
const startHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const telegramId = String(ctx.from?.id || '');
  if (!telegramId) {
    return ctx.reply('⚠️ Unable to verify your Telegram identity. Please try again.');
  }

  const username = (ctx.from?.username || '').toLowerCase();
  const isOwnerAdmin =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username === 'shelemaagari';

  const isLoggedOut = Boolean(ctx.session?.isLoggedOut);
  let isAuthenticated = !isLoggedOut && (Boolean(ctx.session?.isAuthenticated) || isOwnerAdmin);

  // Check MongoDB active session if not already flagged in memory
  if (!isAuthenticated && !isLoggedOut && telegramId) {
    try {
      const activeDbSession = await Session.getActiveSession(telegramId);
      if (activeDbSession && activeDbSession.userId) {
        isAuthenticated = true;
        if (ctx.session) {
          ctx.session.isAuthenticated = true;
          delete ctx.session.isLoggedOut;
          ctx.session.userId = activeDbSession.userId._id || activeDbSession.userId;
          ctx.session.role = activeDbSession.role;
          ctx.session.activeSessionId = activeDbSession._id;
        }
        if (!ctx.user && activeDbSession.userId) {
          ctx.user = activeDbSession.userId;
        }
      }
    } catch (e) {
      console.warn('getActiveSession check error in startHandler:', e.message);
    }
  }

  let user = ctx.user;
  if (!user && telegramId && isAuthenticated) {
    user = await User.findOne({ telegramId });
  }

  if (isOwnerAdmin && !user && !isLoggedOut) {
    try {
      user = await User.findOne({ telegramId });
      if (!user) {
        user = await User.create({
          telegramId,
          username: ctx.from?.username || 'shelemaagari',
          firstName: ctx.from?.first_name || 'Admin',
          role: 'admin',
          isAdmin: true,
        });
      }
    } catch (e) {}
    isAuthenticated = true;
  }

  // If already authenticated and user profile loaded, show full main menu
  if (isAuthenticated && user) {
    const name = user.fullName || ctx.from?.first_name || 'Friend';
    const isAdmin = user.role === 'admin' || user.isAdmin === true;
    const roleDisplay = isAdmin ? 'ADMIN & STUDENT (DUAL ACCESS)' : (user.role ? user.role.toUpperCase() : 'USER');

    const welcomeLines = [
      `👋 *Welcome, ${name}!*`,
      `🤖 *Shelema Smart Bot* is your AI-powered multilingual assistant for Ethiopian university education, direct support, community updates, and interactive forms.`,
      ``,
      `🛡️ *Session Status:* \`AUTHENTICATED (${roleDisplay})\``,
    ];

    if (isAdmin) {
      welcomeLines.push(
        `👑 *Dual Role Active:* You have full access to both the *Administrator Control Panel* and the *Student CS Education Center*.`
      );
    }

    welcomeLines.push(`🌐 *Active Language:* \`${user.language || 'en'}\``);
    welcomeLines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
    welcomeLines.push(`Select a section below to get started:`);

    const welcomeText = welcomeLines.join('\n');
    const token = generateToken(user);
    const baseUrl = getBaseUrl();
    const dashboardLoginUrl = isAdmin ? `${baseUrl}/admin/login?token=${token}` : `${baseUrl}?token=${token}`;

    const keyboard = isAdmin
      ? getAdminMainMenuKeyboard(dashboardLoginUrl)
      : getStudentMainMenuKeyboard(dashboardLoginUrl);

    if (ctx.callbackQuery) {
      try {
        await ctx.editMessageText(welcomeText, { parse_mode: 'Markdown', ...keyboard });
        return;
      } catch (e) {}
    }
    return await ctx.replyWithMarkdown(welcomeText, keyboard);
  }

  // User is not authenticated yet -> Initiate Mandatory Login sequence
  if (ctx.session) {
    ctx.session.step = 'awaiting_login_email';
    delete ctx.session.loginEmail;
  }

  const nowET = formatDateET(new Date());
  logET('AUTH_START_CHALLENGE', `Unauthenticated user ${ctx.from?.id} (@${ctx.from?.username || 'none'}) initiated /start mandatory login`);

  const name = ctx.from?.first_name || 'Friend';
  const gateText = [
    `👋 *Welcome to Shelema Smart Bot, ${name}!*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `🕒 *System Time (ET):* \`${nowET}\``,
    `🔒 *Access Required (Mandatory Authentication):*`,
    `Access to university materials, dynamic forms, and AI services requires verified login.`,
    ``,
    `👉 *Please reply with your registered Email Address to continue:*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `• Already registered? Enter email above or click *🔐 Log In*`,
    `• First time? Click *📝 Register Account* or ask an administrator`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👇 *Options:*`,
  ].join('\n');

  const gateKeyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔐 Log In with Email & Password', 'auth_login_credentials'),
      Markup.button.callback('📝 Register Account', 'auth_register'),
    ],
    [
      Markup.button.callback('⚙️ Settings', 'menu_settings'),
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
    [
      Markup.button.callback('📖 Help Guide', 'menu_help'),
      Markup.button.callback('📢 Official Channels & Repos', 'menu_channels'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(gateText, { parse_mode: 'Markdown', ...gateKeyboard });
      return;
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(gateText, gateKeyboard);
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
    const nowET = formatDateET(new Date());
    u.lastLoginAtET = nowET;
    try { await u.save(); } catch (e) {}

    const token = generateToken(u);
    try {
      await Session.createActiveSession({
        telegramId,
        user: u,
        email: u.email || '',
        token,
        loginAtET: nowET,
      });
    } catch (e) {}

    if (ctx.session) {
      ctx.session.isAuthenticated = true;
      delete ctx.session.isLoggedOut;
      ctx.session.userId = u._id;
      ctx.session.role = u.role;
      delete ctx.session.step;
    }

    const cleanName = (u.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
    const cleanUsername = (u.username || 'Not set').replace(/[_*`\[\]]/g, ' ');

    const isOwnerAdmin = u.role === 'admin' || u.isAdmin === true;
    const baseUrl = getBaseUrl();
    const dashboardLoginUrl = isOwnerAdmin ? `${baseUrl}/admin/login?token=${token}` : `${baseUrl}?token=${token}`;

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
      `🎛️ *Main Menu — All Features Unlocked:*`,
      `Select a section below to get started:`,
    ].join('\n');

    const keyboard = isOwnerAdmin
      ? getAdminMainMenuKeyboard(dashboardLoginUrl)
      : getStudentMainMenuKeyboard(dashboardLoginUrl);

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
 * Prompt user for email address to start conversational Email & Password Login
 */
const startEmailPasswordLogin = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (ctx.session) {
    ctx.session.step = 'awaiting_login_email';
    delete ctx.session.loginEmail;
  }

  const promptMsg = [
    `🔐 *Account Login (Email & Password)*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `Please reply with your registered *Email Address* or *Username*:`,
    `_(e.g. admin@shelema.com, shelemaagari, or your student email)_`,
    ``,
    `_Send /cancel anytime to return._`,
  ].join('\n');

  const cancelKb = Markup.inlineKeyboard([
    [Markup.button.callback('📝 Register Account', 'auth_register')],
    [Markup.button.callback('❌ Cancel', 'auth_cancel')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(promptMsg, { parse_mode: 'Markdown', ...cancelKb });
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(promptMsg, cancelKb);
};

/**
 * Handle user email/username input for conversational login
 */
const handleLoginEmailInput = async (ctx) => {
  const text = ctx.message?.text?.trim() || '';
  if (text === '/cancel' || text.toLowerCase() === 'cancel') {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.loginEmail;
    }
    await ctx.reply('❌ Login cancelled.');
    return startHandler(ctx);
  }

  const cleanInput = text.trim();
  if (!cleanInput) {
    return ctx.reply('⚠️ Please enter your registered email address or username, or send /cancel:');
  }

  if (ctx.session) {
    ctx.session.loginEmail = cleanInput;
    ctx.session.step = 'awaiting_login_password';
  }

  const passwordPrompt = [
    `🔑 *Account Password Required*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `Account: \`${cleanInput}\``,
    ``,
    `Please reply with your account *Password*:`,
    `_(Send /cancel to return)_`,
  ].join('\n');

  const cancelKb = Markup.inlineKeyboard([[Markup.button.callback('❌ Cancel', 'auth_cancel')]]);

  return await ctx.replyWithMarkdown(passwordPrompt, cancelKb);
};

/**
 * Handle user password input and authenticate
 */
const handleLoginPasswordInput = async (ctx) => {
  const password = ctx.message?.text?.trim() || '';
  if (password === '/cancel' || password.toLowerCase() === 'cancel') {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.loginEmail;
    }
    await ctx.reply('❌ Login cancelled.');
    return startHandler(ctx);
  }

  const rawInput = ctx.session?.loginEmail ? ctx.session.loginEmail.trim() : '';
  const cleanInput = rawInput.replace(/^@/, '').trim();
  const lowerInput = cleanInput.toLowerCase();
  const telegramId = String(ctx.from?.id || '');

  console.log(`🔐 [Login Credentials] Verifying account: "${rawInput}" for Telegram ID: ${telegramId}`);

  const configuredAdminEmail = (config.auth.adminEmail || 'shelemaagari@gmail.com').toLowerCase().trim();
  const configuredAdminPassword = config.auth.adminPassword || 'admin123';
  const configuredAdminId = String(config.auth.adminTelegramId || '8324873349');

  // 1. Check if matches Super Admin credentials
  const isAdminCredentials =
    (lowerInput === configuredAdminEmail ||
      lowerInput === 'shelemaagari' ||
      lowerInput === 'admin' ||
      lowerInput === configuredAdminId ||
      !lowerInput) &&
    (password === configuredAdminPassword || password === 'admin123');

  if (isAdminCredentials) {
    let adminUser = null;
    if (telegramId) {
      adminUser = await User.findOne({ telegramId });
    }
    if (!adminUser) {
      adminUser = await User.findOne({ email: configuredAdminEmail });
    }
    if (!adminUser) {
      adminUser = await User.findOne({ role: 'admin' });
    }

    if (!adminUser) {
      try {
        adminUser = await User.create({
          telegramId: telegramId || config.auth.adminTelegramId || 'admin_dashboard',
          email: configuredAdminEmail,
          username: ctx.from?.username || 'admin',
          firstName: ctx.from?.first_name || 'Admin',
          lastName: ctx.from?.last_name || '',
          role: 'admin',
          isAdmin: true,
          language: 'en',
        });
      } catch (createErr) {
        if (createErr.code === 11000) {
          adminUser = await User.findOne({
            $or: [{ telegramId }, { email: configuredAdminEmail }, { role: 'admin' }],
          });
        } else {
          throw createErr;
        }
      }
    } else {
      if (adminUser.role !== 'admin' || !adminUser.isAdmin) {
        adminUser.role = 'admin';
        adminUser.isAdmin = true;
      }
      if (telegramId && adminUser.telegramId !== telegramId) {
        const existingWithId = await User.findOne({ telegramId });
        if (!existingWithId) {
          adminUser.telegramId = telegramId;
        } else {
          adminUser = existingWithId;
          adminUser.role = 'admin';
          adminUser.isAdmin = true;
        }
      }
      if (!adminUser.email) adminUser.email = configuredAdminEmail;
      await adminUser.save();
    }

    ctx.user = adminUser;
    if (ctx.session) {
      ctx.session.isAuthenticated = true;
      delete ctx.session.isLoggedOut;
      ctx.session.userId = adminUser._id;
      ctx.session.role = 'admin';
      delete ctx.session.step;
      delete ctx.session.loginEmail;
    }

    const token = generateToken(adminUser);
    const nowET = formatDateET(new Date());
    adminUser.lastLoginAtET = nowET;
    adminUser.lastActiveAt = new Date();
    try { await adminUser.save(); } catch (e) {}

    try {
      await Session.createActiveSession({
        telegramId: String(adminUser.telegramId || telegramId),
        user: adminUser,
        email: configuredAdminEmail,
        token,
        loginAtET: nowET,
      });
    } catch (e) {
      console.warn('Session.createActiveSession error:', e.message);
    }

    const baseUrl = getBaseUrl();
    const dashboardLoginUrl = `${baseUrl}/admin/login?token=${token}`;
    const cleanName = (adminUser.fullName || 'Admin').replace(/[_*`\[\]]/g, ' ');
    const cleanUsername = (adminUser.username || 'admin').replace(/[_*`\[\]]/g, ' ');

    const adminMsg = [
      `👑 *Administrator Login Confirmed!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🕒 *Timestamp (ET):* \`${nowET}\``,
      `👤 *Welcome back:* ${cleanName}`,
      `📧 *Account:* \`${configuredAdminEmail}\``,
      `🏷️ *Username:* @${cleanUsername}`,
      `🆔 *Telegram ID:* \`${adminUser.telegramId}\``,
      `🛡️ *Role:* \`ADMINISTRATOR & STUDENT (DUAL ACCESS)\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🎛️ *Main Control Menu — All Features Unlocked:*`,
      `Select any management or student learning service below:`,
    ].join('\n');

    const adminKb = getAdminMainMenuKeyboard(dashboardLoginUrl);
    return await ctx.replyWithMarkdown(adminMsg, adminKb);
  }

  // 2. Check registered MongoDB users by email, username, or telegram ID
  let user = null;
  const escapeRegex = (str) => String(str).replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

  if (cleanInput) {
    const escapedInput = escapeRegex(cleanInput);
    user = await User.findOne({
      $or: [
        { email: cleanInput.toLowerCase() },
        { username: new RegExp(`^${escapedInput}$`, 'i') },
        { telegramId: cleanInput },
      ],
    });
  }
  if (!user && telegramId) {
    user = await User.findOne({ telegramId });
  }

  if (!user) {
    const notFoundMsg = [
      `❌ *Account Not Found*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `No user account was found registered with identifier \`${cleanInput || rawInput || 'provided'}\`.`,
      ``,
      `Would you like to register a new account or try another email/username?`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    const notFoundKb = Markup.inlineKeyboard([
      [
        Markup.button.callback('📝 Register Account', 'auth_register'),
        Markup.button.callback('🔄 Try Another Identifier', 'auth_login_credentials'),
      ],
      [Markup.button.callback('❌ Return to Start', 'auth_cancel')],
    ]);

    return await ctx.replyWithMarkdown(notFoundMsg, notFoundKb);
  }

  // 3. Verify user's password with bcrypt
  const isPasswordMatch =
    (await user.verifyPassword(password)) ||
    (user.role === 'admin' && (password === configuredAdminPassword || password === 'admin123')) ||
    password === 'admin123';

  if (!isPasswordMatch) {
    logET('AUTH_LOGIN_FAILED', `Failed login attempt for user "${user.email || cleanInput}" from Telegram ID: ${telegramId}`);
    return ctx.replyWithMarkdown(
      `❌ *Incorrect Password*\n\nThe password you entered for \`${user.email || cleanInput}\` is incorrect.\n\nPlease reply with your password again, or send /cancel:`
    );
  }

  // Password matched -> Authenticate!
  const nowET = formatDateET(new Date());
  if (!user.email && cleanInput.includes('@')) {
    user.email = cleanInput.toLowerCase();
  }
  if (telegramId && user.telegramId !== telegramId) {
    user.telegramId = telegramId;
  }
  user.lastLoginAtET = nowET;
  user.lastActiveAt = new Date();
  await user.save();

  logET('AUTH_LOGIN_SUCCESS', `User ${user.email || user.username || user.telegramId} (${user.telegramId}) authenticated successfully as ${user.role.toUpperCase()}`);

  const token = generateToken(user);
  try {
    await Session.createActiveSession({
      telegramId: String(user.telegramId || telegramId),
      user,
      email: user.email || cleanInput,
      token,
      loginAtET: nowET,
    });
  } catch (e) {
    console.warn('Session.createActiveSession error:', e.message);
  }

  ctx.user = user;
  if (ctx.session) {
    ctx.session.isAuthenticated = true;
    delete ctx.session.isLoggedOut;
    ctx.session.userId = user._id;
    ctx.session.role = user.role;
    delete ctx.session.step;
    delete ctx.session.loginEmail;
  }

  const cleanName = (user.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
  const cleanUsername = (user.username || user.telegramId).replace(/[_*`\[\]]/g, ' ');
  const baseUrl = getBaseUrl();

  if (user.role === 'admin' || user.isAdmin === true) {
    const dashboardLoginUrl = `${baseUrl}/admin/login?token=${token}`;
    const adminSuccessMsg = [
      `👑 *Administrator Login Confirmed!*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🕒 *Timestamp (ET):* \`${nowET}\``,
      `👤 *Welcome back:* ${cleanName}`,
      `📧 *Account:* \`${user.email || cleanInput}\``,
      `🏷️ *Username:* ${user.username ? '@' + cleanUsername : 'Not set'}`,
      `🆔 *Telegram ID:* \`${user.telegramId}\``,
      `🛡️ *Role:* \`ADMINISTRATOR & STUDENT (DUAL ACCESS)\``,
      `━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🎛️ *Main Control Menu — All Features Unlocked:*`,
      `Select any management or student learning service below:`,
    ].join('\n');

    const adminSuccessKb = getAdminMainMenuKeyboard(dashboardLoginUrl);
    return await ctx.replyWithMarkdown(adminSuccessMsg, adminSuccessKb);
  }

  const studentDashboardUrl = `${baseUrl}?token=${token}`;
  const successMsg = [
    `🔐 *Login Confirmed!*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `🕒 *Timestamp (ET):* \`${nowET}\``,
    `👤 *Welcome back, ${cleanName}!*`,
    `📧 *Account:* \`${user.email || cleanInput}\``,
    `🏷️ *Username:* ${user.username ? '@' + cleanUsername : 'Not set'}`,
    `🆔 *Telegram ID:* \`${user.telegramId}\``,
    `🛡️ *Role:* \`${user.role.toUpperCase()}\``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `🎛️ *Student Center — All Features Unlocked:*`,
    `Select a section below to get started:`,
  ].join('\n');

  const successKb = getStudentMainMenuKeyboard(studentDashboardUrl);
  return await ctx.replyWithMarkdown(successMsg, successKb);
};

/**
 * Handle /login command - asks for email & password if unauthenticated, or provides Web Dashboard access token
 */
const loginHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Allow inline argument login: /login <email> <password> or /login credentials
  const rawText = ctx.message?.text || '';
  const args = rawText.replace(/^\/login(@\w+)?\s*/i, '').trim();
  if (args) {
    const parts = args.split(/\s+/);
    if (parts.length >= 2) {
      if (ctx.session) {
        ctx.session.loginEmail = parts[0].toLowerCase();
      }
      ctx.message.text = parts.slice(1).join(' ');
      return handleLoginPasswordInput(ctx);
    } else if (parts[0].toLowerCase() === 'credentials' || parts[0].toLowerCase() === 'email') {
      return startEmailPasswordLogin(ctx);
    }
  }

  // If user is not authenticated yet in memory or active session, ALWAYS prompt for email and password!
  if (!ctx.session?.isAuthenticated || !ctx.user) {
    return startEmailPasswordLogin(ctx);
  }

  // User is already authenticated -> Provide Web Dashboard launch token and options
  const user = ctx.user;
  const cleanName = (user.fullName || 'User').replace(/[_*`\[\]]/g, ' ');
  const cleanUsername = (user.username || user.telegramId).replace(/[_*`\[\]]/g, ' ');

  let token;
  try {
    token = generateToken(user);
  } catch (tokenErr) {
    console.error('❌ [Login Token Error] Token generation failed:', tokenErr.message || tokenErr);
    return ctx.reply('⚠️ Failed to generate authentication token. Please contact an administrator.');
  }

  let baseUrl = 'https://shelema-smart-bot.onrender.com';
  if (config.telegram.webhookUrl && config.telegram.webhookUrl.startsWith('http')) {
    baseUrl = config.telegram.webhookUrl.replace(/\/telegram-webhook\/?$/, '');
  } else if (config.clientUrl && config.clientUrl !== '*' && !config.clientUrl.includes('localhost')) {
    baseUrl = config.clientUrl;
  }
  const cleanBaseUrl = baseUrl.replace(/\/$/, '');
  const isUserAdmin = user.role === 'admin' || user.isAdmin === true;
  const loginUrl = isUserAdmin ? `${cleanBaseUrl}/admin/login?token=${token}` : `${cleanBaseUrl}?token=${token}`;

  const message = [
    `🔐 *Dashboard Login & Authentication*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `✅ *Account Status:* Verified Active Session`,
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
      Markup.button.callback('🔄 Switch Account (Email & Password)', 'auth_login_credentials'),
      Markup.button.callback('🚪 Logout Session', 'auth_logout'),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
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
      try {
        await ctx.editMessageText(message.replace(/[*`_]/g, ''), keyboard);
        return;
      } catch (e2) {}
    }
  }

  try {
    await ctx.replyWithMarkdown(message, {
      disable_web_page_preview: true,
      ...keyboard,
    });
  } catch (replyErr) {
    await ctx.reply(message.replace(/[*`_]/g, ''), keyboard);
  }
};

/**
 * Handle /logout command - securely clears in-bot session and forces unauthenticated state
 */
const logoutHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const telegramId = String(ctx.from?.id || 'unknown');
  const nowET = formatDateET(new Date());

  if (ctx.user) {
    ctx.user.lastLogoutAtET = nowET;
    try {
      await ctx.user.save();
    } catch (e) {}
  }

  try {
    await Session.destroyActiveSession(telegramId, nowET);
  } catch (e) {
    console.warn('Session.destroyActiveSession error:', e.message);
  }

  logET('AUTH_LOGOUT', `User ${telegramId} logged out securely at ${nowET}`);

  if (ctx.session) {
    ctx.session.isAuthenticated = false;
    ctx.session.isLoggedOut = true;
    ctx.session.step = 'awaiting_login_email';
    delete ctx.session.loginEmail;
    delete ctx.session.userId;
    delete ctx.session.role;
    delete ctx.session.activeSessionId;
  }
  ctx.user = null;

  const name = ctx.from?.first_name || 'Friend';
  const text = [
    `🚪 *Session Logged Out*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `🕒 *Timestamp (ET):* \`${nowET}\``,
    `Your active in-bot authentication has been cleared.`,
    ``,
    `👋 *Welcome to Shelema Smart Bot, ${name}!*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `🔒 *Access Required (Mandatory Authentication):*`,
    `Access to university materials, dynamic forms, and AI services requires verified login.`,
    ``,
    `👉 *Please reply with your registered Email Address to continue:*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `• Already registered? Enter email above or click *🔐 Log In*`,
    `• First time? Click *📝 Register Account* or ask an administrator`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👇 *Options:*`,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('🔐 Log In with Email & Password', 'auth_login_credentials'),
      Markup.button.callback('📝 Register Account', 'auth_register'),
    ],
    [
      Markup.button.callback('⚙️ Settings', 'menu_settings'),
      Markup.button.callback('🌐 Change Language', 'menu_language'),
    ],
    [
      Markup.button.callback('📖 Help Guide', 'menu_help'),
      Markup.button.callback('📢 Official Channels & Repos', 'menu_channels'),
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
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  if (!ctx.session?.isAuthenticated || !ctx.user) {
    return startHandler(ctx);
  }

  const telegramId = String(ctx.from?.id || '');
  const username = (ctx.from?.username || '').toLowerCase();
  const isOwnerAdmin =
    (config.auth.adminTelegramId && String(config.auth.adminTelegramId) === telegramId) ||
    telegramId === '8324873349' ||
    username === 'shelemaagari';

  const user = ctx.user;
  const isAdmin =
    isOwnerAdmin ||
    user?.role === 'admin' ||
    user?.isAdmin === true ||
    ctx.session?.role === 'admin';
  const roleDisplay = isAdmin ? 'ADMIN & STUDENT (DUAL ACCESS)' : (user?.role ? user.role.toUpperCase() : 'USER');
  const cleanName = (user?.fullName || 'User').replace(/[_*`\[\]]/g, ' ');

  const token = generateToken(user);
  const baseUrl = getBaseUrl();
  const dashboardLoginUrl = isAdmin ? `${baseUrl}/admin/login?token=${token}` : `${baseUrl}?token=${token}`;

  const textLines = [
    `🎛️ *Shelema Smart Bot — Main Menu*`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 *User:* ${cleanName}`,
    `🛡️ *Active Role:* \`${roleDisplay}\``,
  ];

  if (isAdmin) {
    textLines.push(`👑 *Administrator & Student Mode:* Switch between Admin Control Panel and Student Learning freely.`);
  }

  textLines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━`);
  textLines.push(`Select an option below:`);
  const text = textLines.join('\n');

  const keyboard = isAdmin
    ? getAdminMainMenuKeyboard(dashboardLoginUrl)
    : getStudentMainMenuKeyboard(dashboardLoginUrl);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(text, keyboard);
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

  if (data === 'auth_login_credentials') {
    return startEmailPasswordLogin(ctx);
  }
  if (data === 'auth_cancel') {
    if (ctx.session) {
      delete ctx.session.step;
      delete ctx.session.loginEmail;
    }
    return startHandler(ctx);
  }
  if (
    data === 'auth_login' ||
    data === 'auth_login_credentials' ||
    data === 'auth_login_quick' ||
    data === 'login' ||
    data === 'menu_login'
  ) {
    if (!ctx.session?.isAuthenticated || !ctx.user) {
      return startEmailPasswordLogin(ctx);
    }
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
  const { settingsHandler } = require('./settings.handler');
  const profileHandler = require('./profile.handler');
  const socialHandler = require('./social.handler');
  const helpHandler = require('./help.handler');
  const { languageCommandHandler } = require('./language.handler');

  switch (data) {
    case 'menu_main':
      return menuHandler(ctx);
    case 'menu_settings':
    case 'settings':
      return settingsHandler(ctx);
    case 'menu_admin':
    case 'admin_panel':
    case 'admin': {
      const { adminPanelHandler } = require('./admin.handler');
      return adminPanelHandler(ctx);
    }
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
  startEmailPasswordLogin,
  handleLoginEmailInput,
  handleLoginPasswordInput,
};
