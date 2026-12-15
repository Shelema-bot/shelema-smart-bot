const { Telegraf, session } = require('telegraf');
const config = require('../config/env');
const userSessionMiddleware = require('./middlewares/userSession.middleware');
const authGateMiddleware = require('./middlewares/authGate.middleware');
const requireAdmin = require('./middlewares/requireAdmin.middleware');
const {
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
} = require('./handlers/core.handler');
const {
  settingsHandler,
  settingsCallbackHandler,
  settingsTextHandler,
} = require('./handlers/settings.handler');
const { languageCommandHandler, languageCallbackHandler } = require('./handlers/language.handler');
const profileHandler = require('./handlers/profile.handler');
const { socialHandler, channelsHandler } = require('./handlers/social.handler');
const helpHandler = require('./handlers/help.handler');
const {
  aiCommandHandler,
  aiTextHandler,
  aiCancelHandler,
  processAiQuery,
} = require('./handlers/ai.handler');
const {
  educationHandler,
  universitiesHandler,
  yearPromptHandler,
  semesterPromptHandler,
  coursesHandler,
  materialsHandler,
  practiceHandler,
  takeExamHandler,
  answerQuestionHandler,
  projectsHandler,
  viewProjectHandler,
  tutorHandler,
  progressHandler,
  educationCallbackHandler,
} = require('./handlers/education.handler');
const {
  supportCommandHandler,
  supportTextHandler,
  supportCancelHandler,
  adminReplyCommandHandler,
  contactHandler,
} = require('./handlers/messaging.handler');
const {
  formCallbackHandler,
  formTextHandler,
} = require('./handlers/form.handler');
const {
  adminPanelHandler,
  createFormCommandHandler,
  statsCommandHandler,
  promoteCommandHandler,
  setRoleCommandHandler,
  adminStudentsHandler,
  adminActionHandler,
  adminSupportInboxHandler,
  addUserCommandHandler,
  adminAddUserTextHandler,
  adminReplyTextHandler,
  adminEduHubHandler,
  adminEduCoursesHandler,
  adminDeleteCourseHandler,
  adminEduResourcesHandler,
  adminDeleteResourceHandler,
  addCourseCommandHandler,
  deleteCourseCommandHandler,
  addVideoCommandHandler,
  uploadDocCommandHandler,
  addExamCommandHandler,
  adminDocumentHandler,
  adminVideoMediaHandler,
  adminEduTextHandler,
} = require('./handlers/admin.handler');
const {
  checkResultPromptHandler,
  resultCancelHandler,
  resultQueryTextHandler,
} = require('./handlers/result.handler');
const {
  businessUpdateMiddleware,
  businessCommandHandler,
  autoReplyCommandHandler,
  presenceCommandHandler,
  businessCallbackHandler,
} = require('./handlers/business.handler');

const TELEGRAM_ALLOWED_UPDATES = [
  'message',
  'edited_message',
  'channel_post',
  'edited_channel_post',
  'business_connection',
  'business_message',
  'edited_business_message',
  'deleted_business_messages',
  'callback_query',
  'inline_query',
  'chosen_inline_result',
  'my_chat_member',
  'chat_member',
  'chat_join_request',
];

let bot = null;

const initBot = async () => {
  if (!config.telegram.botToken) {
    console.warn('⚠️  [Telegram Bot] TELEGRAM_BOT_TOKEN is not configured.');
    console.warn('ℹ️  Add your bot token to backend/.env to activate the Telegram bot service.');
    return null;
  }

  try {
    bot = new Telegraf(config.telegram.botToken);

    // 0. Telegram Business updates (business_connection, business_message, etc.)
    // Handled before student session/auth-gate middleware so external business contacts
    // receive direct business replies and are never routed into the student auth gate.
    bot.use(businessUpdateMiddleware);

    // 1. Telegraf built-in in-memory session middleware
    bot.use(session());

    // 2. Global MongoDB user mapping & session middleware
    bot.use(userSessionMiddleware);

    // 2.5 Global Authentication Gate Middleware (requires Login or Register after Start)
    bot.use(authGateMiddleware);

    // 3. Core Navigation & Authentication Commands
    bot.command('start', startHandler);
    bot.command('register', registerHandler);
    bot.command('login', loginHandler);
    bot.command('logout', logoutHandler);
    bot.command('menu', menuHandler);
    bot.command('settings', settingsHandler);
    bot.command('changepassword', (ctx) => {
      if (ctx.session) ctx.session.step = 'settings_awaiting_new_password';
      return ctx.replyWithMarkdown('🔑 *Change Password*\nPlease enter your new password (minimum 4 characters):');
    });
    bot.command('forms', formsHandler);
    bot.command('form', formsHandler);
    bot.command('profile', profileHandler);
    bot.command('language', languageCommandHandler);
    bot.command('lang', languageCommandHandler);
    bot.command('help', helpHandler);
    bot.command('social', requireAdmin, channelsHandler);
    bot.command('channels', requireAdmin, channelsHandler);
    bot.command('channel', requireAdmin, channelsHandler);

    // 4. Built-in AI Assistant & Tutor Commands
    bot.command('ai', aiCommandHandler);
    bot.command('ask', aiCommandHandler);
    bot.command('gemini', aiCommandHandler);

    // 5. Direct Messaging, Administrator Contact & Support Commands
    bot.command('contact', contactHandler);
    bot.command('support', supportCommandHandler);
    bot.command('message', supportCommandHandler);
    bot.command('dm', supportCommandHandler);
    bot.command('directmessage', supportCommandHandler);
    bot.command('msg', supportCommandHandler);
    bot.command('adminreply', adminReplyCommandHandler);
    bot.command('cancel', async (ctx, next) => {
      if (
        ctx.session?.step === 'awaiting_login_email' ||
        ctx.session?.step === 'awaiting_login_password'
      ) {
        delete ctx.session.step;
        delete ctx.session.loginEmail;
        await ctx.reply('❌ Login cancelled.');
        return startHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('admin_awaiting_adduser_')) {
        delete ctx.session.step;
        delete ctx.session.addUserEmail;
        delete ctx.session.addUserPassword;
        await ctx.reply('❌ User registration cancelled.');
        return adminPanelHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('admin_awaiting_')) {
        delete ctx.session.step;
        await ctx.reply('❌ Action cancelled.');
        return adminEduHubHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('settings_awaiting_')) {
        delete ctx.session.step;
        await ctx.reply('❌ Settings update cancelled.');
        return settingsHandler(ctx);
      }
      if (ctx.session?.step === 'awaiting_ai_query') {
        return aiCancelHandler(ctx);
      }
      if (ctx.session?.step === 'awaiting_result_query') {
        return resultCancelHandler(ctx);
      }
      if (ctx.session?.step === 'filling_form') {
        delete ctx.session.step;
        delete ctx.session.formState;
        return ctx.reply('❌ Form filling cancelled.');
      }
      if (ctx.session?.step === 'awaiting_support_message') {
        return supportCancelHandler(ctx);
      }
      return next();
    });

    // 5. Restricted Administrator Commands
    bot.command('admin', adminPanelHandler);
    bot.command('createform', createFormCommandHandler);
    bot.command('stats', statsCommandHandler);
    bot.command('promote', promoteCommandHandler);
    bot.command('setrole', setRoleCommandHandler);
    bot.command('changerole', setRoleCommandHandler);
    bot.command('adduser', addUserCommandHandler);
    bot.command('users', adminStudentsHandler);
    bot.command('customers', adminStudentsHandler);
    bot.command('csadmin', requireAdmin, adminEduHubHandler);
    bot.command('addcourse', requireAdmin, addCourseCommandHandler);
    bot.command('deletecourse', requireAdmin, deleteCourseCommandHandler);
    bot.command('addvideo', requireAdmin, addVideoCommandHandler);
    bot.command('uploaddoc', requireAdmin, uploadDocCommandHandler);
    bot.command('addexam', requireAdmin, addExamCommandHandler);
    bot.command('business', requireAdmin, businessCommandHandler);
    bot.command('autoreply', requireAdmin, autoReplyCommandHandler);
    bot.command('online', requireAdmin, (ctx) => presenceCommandHandler(ctx, 'online'));
    bot.command('offline', requireAdmin, (ctx) => presenceCommandHandler(ctx, 'offline'));
    bot.command('auto', requireAdmin, (ctx) => presenceCommandHandler(ctx, 'auto'));

    // 6. Student Academic Results Commands
    bot.command('result', checkResultPromptHandler);
    bot.command('results', checkResultPromptHandler);
    bot.command('checkresult', checkResultPromptHandler);

    // 7. Ethiopian Education Center Commands
    bot.command('education', educationHandler);
    bot.command('universities', universitiesHandler);
    bot.command('courses', coursesHandler);
    bot.command('materials', materialsHandler);
    bot.command('practice', practiceHandler);
    bot.command('projects', projectsHandler);
    bot.command('tutor', tutorHandler);
    bot.command('myprogress', progressHandler);
    bot.command('progress', progressHandler);

    // 8. Explicit & Inline Keyboard Action Callbacks
    bot.action(['login', 'dashboard_login', 'auth_login', 'menu_login'], loginHandler);
    bot.action(['register', 'auth_register', 'menu_register'], registerHandler);
    bot.action(['logout', 'auth_logout'], logoutHandler);
    bot.action(['ai', 'menu_ai', 'ask_ai'], aiCommandHandler);
    bot.action('ai_cancel', aiCancelHandler);
    bot.action(['contact', 'menu_contact'], contactHandler);
    bot.action(['channels', 'menu_channels', 'social', 'menu_social'], requireAdmin, channelsHandler);
    bot.action(['support', 'direct_support', 'direct_message', 'dm', 'menu_support', 'support_start'], supportCommandHandler);
    bot.action('support_cancel', supportCancelHandler);
    bot.action(['result', 'menu_result', 'check_result', 'edu_result'], checkResultPromptHandler);
    bot.action('result_cancel', resultCancelHandler);
    bot.action(/^form_/, formCallbackHandler);
    bot.action(['admin', 'admin_panel', 'menu_admin'], adminPanelHandler);
    bot.action(/^admin_/, adminActionHandler);
    bot.action(/^settings_/, settingsCallbackHandler);
    bot.action(/^menu_/, menuActionHandler);
    bot.action(/^auth_/, authActionHandler);
    bot.action(/^lang_(om|am|en)$/, languageCallbackHandler);
    bot.action(/^edu_/, educationCallbackHandler);
    bot.action(/^biz_/, businessCallbackHandler);

    // 9.5 Conversational Text Pre-Interceptor (prioritizes active multi-step wizards before bot.hears regex)
    bot.use(async (ctx, next) => {
      if (ctx.message?.text && !ctx.message.text.startsWith('/')) {
        const text = ctx.message.text.trim();
        if (text.toLowerCase() === 'cancel' || text === '❌ Cancel') {
          return next();
        }
        if (ctx.session?.step === 'awaiting_login_email') {
          return handleLoginEmailInput(ctx);
        }
        if (ctx.session?.step === 'awaiting_login_password') {
          return handleLoginPasswordInput(ctx);
        }
        if (ctx.session?.step?.startsWith('admin_awaiting_adduser_')) {
          return adminAddUserTextHandler(ctx);
        }
        if (ctx.session?.step?.startsWith('admin_awaiting_')) {
          return adminEduTextHandler(ctx);
        }
        if (ctx.session?.step?.startsWith('settings_awaiting_')) {
          return settingsTextHandler(ctx);
        }
      }
      return next();
    });

    // 10. Button Text & Reply Keyboard Matchers
    bot.hears(/^(👑\s*)?admin(\s*panel|\s*control\s*panel)?$/i, adminPanelHandler);
    bot.hears(/^(🔐\s*)?dashboard\s*login$/i, loginHandler);
    bot.hears(/^(🔐\s*)?login$/i, loginHandler);
    bot.hears(/^(📝\s*)?register(\s*account)?$/i, registerHandler);
    bot.hears(/^(⚙️\s*)?settings$/i, settingsHandler);
    bot.hears(/^(🤖\s*)?(ai(\s*assistant)?|ask\s*ai)$/i, aiCommandHandler);
    bot.hears(/^(📞\s*)?(contact(\s*admin)?)$/i, contactHandler);
    bot.hears(/^(📢\s*)?channels?(\s*(&|and)?\s*repos?)?$/i, channelsHandler);
    bot.hears(/^(💬\s*)?(direct\s*(message|support)|dm|support|message)$/i, supportCommandHandler);
    bot.hears(/^(📊\s*|🎓\s*)?(check\s*)?results?$/i, checkResultPromptHandler);
    bot.hears(/^(🎓\s*)?(cs\s*)?education(\s*center)?$/i, educationHandler);
    bot.hears(/^(📋\s*)?(dynamic\s*)?forms?$/i, formsHandler);
    bot.hears(/^(👤\s*)?(my\s*)?profile$/i, profileHandler);
    bot.hears(/^(🎛️\s*)?(main\s*)?menu$/i, menuHandler);
    bot.hears(/^(🌐\s*)?(change\s*)?language$/i, languageCommandHandler);
    bot.hears(/^(📖\s*)?help(\s*guide)?$/i, helpHandler);
    bot.hears(/^(🔗\s*)?social(\s*links)?$/i, channelsHandler);
    bot.hears(/^(❌\s*)?cancel$/i, async (ctx, next) => {
      if (
        ctx.session?.step === 'awaiting_login_email' ||
        ctx.session?.step === 'awaiting_login_password'
      ) {
        delete ctx.session.step;
        delete ctx.session.loginEmail;
        await ctx.reply('❌ Login cancelled.');
        return startHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('admin_awaiting_adduser_')) {
        delete ctx.session.step;
        delete ctx.session.addUserEmail;
        delete ctx.session.addUserPassword;
        await ctx.reply('❌ User registration cancelled.');
        return adminPanelHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('admin_awaiting_')) {
        delete ctx.session.step;
        await ctx.reply('❌ Action cancelled.');
        return adminEduHubHandler(ctx);
      }
      if (ctx.session?.step?.startsWith('settings_awaiting_')) {
        delete ctx.session.step;
        await ctx.reply('❌ Settings update cancelled.');
        return settingsHandler(ctx);
      }
      if (ctx.session?.step === 'awaiting_ai_query') {
        return aiCancelHandler(ctx);
      }
      if (ctx.session?.step === 'awaiting_result_query') {
        return resultCancelHandler(ctx);
      }
      if (ctx.session?.step === 'filling_form') {
        delete ctx.session.step;
        delete ctx.session.formState;
        return ctx.reply('❌ Form filling cancelled.');
      }
      if (ctx.session?.step === 'awaiting_support_message') {
        return supportCancelHandler(ctx);
      }
      return next();
    });

    // 11. Interactive Conversational Text Handler (Results, Dynamic Forms, Support & AI Inquiries)
    bot.on('text', async (ctx, next) => {
      // Priority 0.04: Admin CS Education Multi-Step Wizards
      if (ctx.session?.step?.startsWith('admin_awaiting_')) {
        return adminEduTextHandler(ctx);
      }

      // Priority 0.05: Admin Add User Registration Wizard
      if (ctx.session?.step?.startsWith('admin_awaiting_adduser_')) {
        return adminAddUserTextHandler(ctx);
      }

      // Priority 0.1: Conversational Login with Email & Password
      if (ctx.session?.step === 'awaiting_login_email') {
        return handleLoginEmailInput(ctx);
      }
      if (ctx.session?.step === 'awaiting_login_password') {
        return handleLoginPasswordInput(ctx);
      }

      // Priority 0.2: Account Settings Conversational Updates
      if (ctx.session?.step?.startsWith('settings_awaiting_')) {
        return settingsTextHandler(ctx);
      }
      // Priority 1: Student Academic Result Inquiry
      if (ctx.session?.step === 'awaiting_result_query') {
        const text = ctx.message?.text?.trim() || '';
        if (text.startsWith('/')) {
          if (text === '/cancel') {
            return resultCancelHandler(ctx);
          }
          delete ctx.session.step;
          return next();
        }
        return resultQueryTextHandler(ctx);
      }

      // Priority 2: Interactive Dynamic Form Filling
      if (ctx.session?.step === 'filling_form') {
        const text = ctx.message?.text?.trim() || '';
        if (text.startsWith('/')) {
          if (text === '/cancel') {
            delete ctx.session.step;
            delete ctx.session.formState;
            return ctx.reply('❌ Form filling cancelled.');
          }
          delete ctx.session.step;
          delete ctx.session.formState;
          return next();
        }
        return formTextHandler(ctx);
      }

      // Priority 3: Direct Support Inquiries
      if (ctx.session?.step === 'awaiting_support_message') {
        const text = ctx.message?.text?.trim() || '';
        if (text.startsWith('/')) {
          if (text === '/cancel') {
            return supportCancelHandler(ctx);
          }
          delete ctx.session.step;
          return next();
        }
        return supportTextHandler(ctx);
      }

      // Priority 4: Interactive AI Assistant Inquiries
      if (ctx.session?.step === 'awaiting_ai_query') {
        const text = ctx.message?.text?.trim() || '';
        if (text.startsWith('/')) {
          if (text === '/cancel') {
            return aiCancelHandler(ctx);
          }
          delete ctx.session.step;
          return next();
        }
        return aiTextHandler(ctx);
      }

      // Priority 5: Direct Messages & Natural Language Inquiries
      const rawText = ctx.message?.text?.trim() || '';
      if (rawText && !rawText.startsWith('/')) {
        // In 1-on-1 private chat (direct message), allow direct conversational messaging with AI
        if (!ctx.chat || ctx.chat.type === 'private') {
          return aiTextHandler(ctx);
        }

        // In group chats, respond when explicitly tagged / mentioned
        const botUsername = ctx.botInfo?.username;
        if (botUsername && rawText.toLowerCase().includes(`@${botUsername.toLowerCase()}`)) {
          const cleanedQuery = rawText.replace(new RegExp(`@${botUsername}`, 'gi'), '').trim();
          if (cleanedQuery) {
            const userLang = ctx.user?.language || 'en';
            return processAiQuery(ctx, cleanedQuery, userLang);
          }
        }
      }

      return next();
    });

    // 11.5 Administrative Media Ingestion Handlers (Course Materials, Video Tutorials, Past Exams)
    bot.on('document', adminDocumentHandler);
    bot.on('video', adminVideoMediaHandler);

    // 10. Catch-all for unhandled callback queries to guarantee buttons never spin/hang
    bot.on('callback_query', async (ctx, next) => {
      try {
        await ctx.answerCbQuery();
      } catch (e) {
        // Ignore expired query errors
      }
      return next();
    });

    // Error handling
    bot.catch((err, ctx) => {
      console.error(`❌ [Telegraf Error] for ${ctx.updateType}:`, err);
    });

    // 8. Webhook Mode vs Long-Polling Mode
    const rawWebhook = config.telegram.webhookUrl ? config.telegram.webhookUrl.trim() : '';
    const isWebhookMode = Boolean(rawWebhook);

    if (isWebhookMode) {
      let webhookEndpoint = rawWebhook;
      if (!webhookEndpoint.endsWith('/telegram-webhook')) {
        webhookEndpoint = `${webhookEndpoint.replace(/\/$/, '')}/telegram-webhook`;
      }

      console.log(`📡 [Telegram Bot] Configuring Webhook mode: ${webhookEndpoint}`);
      try {
        bot.botInfo = await bot.telegram.getMe();
        const webhookOpts = {
          drop_pending_updates: false,
          allowed_updates: TELEGRAM_ALLOWED_UPDATES,
        };
        if (config.telegram.webhookSecret) {
          webhookOpts.secret_token = config.telegram.webhookSecret;
        }
        await bot.telegram.setWebhook(webhookEndpoint, webhookOpts);
        console.log(`✅ [Telegram Bot] Webhook successfully registered for @${bot.botInfo?.username} with Telegram Business updates enabled.`);
      } catch (webhookErr) {
        console.error(`❌ [Telegram Bot] Failed to register webhook:`, webhookErr.message);
      }
      // DO NOT call bot.launch() here to prevent 409 Conflict with Webhook
    } else {
      // Local development polling: first remove any active webhook to prevent 409 Conflict
      try {
        await bot.telegram.deleteWebhook({ drop_pending_updates: false });
      } catch (delErr) {
        // Ignore deletion errors if no webhook was registered
      }

      bot
        .launch(
          {
            dropPendingUpdates: false,
            allowedUpdates: TELEGRAM_ALLOWED_UPDATES,
          },
          () => {
            console.log(`🤖 [Telegram Bot] Long-polling successfully launched for @${bot.botInfo?.username || 'bot'} (Telegram Business updates enabled).`);
          }
        )
        .catch((err) => {
          console.error(`❌ [Telegram Bot] Polling launch error:`, err.message);
        });
    }

    return bot;
  } catch (error) {
    console.error(`❌ [Telegram Bot] Initialization error:`, error.message);
    return null;
  }
};

const getBot = () => bot;

const syncWebhook = async (targetUrl) => {
  if (!bot) return { success: false, message: 'Bot not initialized' };
  const rawUrl = targetUrl || config.telegram.webhookUrl || 'https://shelema-smart-bot.onrender.com/telegram-webhook';
  let endpoint = rawUrl.trim();
  if (!endpoint.endsWith('/telegram-webhook')) {
    endpoint = `${endpoint.replace(/\/$/, '')}/telegram-webhook`;
  }
  const webhookOpts = {
    drop_pending_updates: false,
    allowed_updates: TELEGRAM_ALLOWED_UPDATES,
  };
  if (config.telegram.webhookSecret) {
    webhookOpts.secret_token = config.telegram.webhookSecret;
  }
  await bot.telegram.setWebhook(endpoint, webhookOpts);
  const info = await bot.telegram.getWebhookInfo();
  return { success: true, endpoint, info };
};

const stopBot = () => {
  if (bot) {
    console.log('🛑 [Telegram Bot] Stopping bot...');
    try {
      bot.stop('SIGTERM');
    } catch (e) {}
  }
};

module.exports = {
  bot,
  initBot,
  getBot,
  syncWebhook,
  stopBot,
  TELEGRAM_ALLOWED_UPDATES,
};
