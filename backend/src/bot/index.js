const { Telegraf, session } = require('telegraf');
const config = require('../config/env');
const userSessionMiddleware = require('./middlewares/userSession.middleware');
const {
  startHandler,
  registerHandler,
  loginHandler,
  logoutHandler,
  menuHandler,
  formsHandler,
  authActionHandler,
  menuActionHandler,
} = require('./handlers/core.handler');
const { languageCommandHandler, languageCallbackHandler } = require('./handlers/language.handler');
const profileHandler = require('./handlers/profile.handler');
const { socialHandler, channelsHandler } = require('./handlers/social.handler');
const helpHandler = require('./handlers/help.handler');
const {
  aiCommandHandler,
  aiTextHandler,
  aiCancelHandler,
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
  adminActionHandler,
} = require('./handlers/admin.handler');
const {
  checkResultPromptHandler,
  resultCancelHandler,
  resultQueryTextHandler,
} = require('./handlers/result.handler');
const {
  footballMenuHandler,
  leagueLiveMatchesHandler,
  footballAlertsMenuHandler,
  footballCallbackHandler,
} = require('./handlers/football.handler');

let bot = null;

const initBot = async () => {
  if (!config.telegram.botToken) {
    console.warn('⚠️  [Telegram Bot] TELEGRAM_BOT_TOKEN is not configured.');
    console.warn('ℹ️  Add your bot token to backend/.env to activate the Telegram bot service.');
    return null;
  }

  try {
    bot = new Telegraf(config.telegram.botToken);

    // 1. Telegraf built-in in-memory session middleware
    bot.use(session());

    // 2. Global MongoDB user mapping & auto-registration middleware
    bot.use(userSessionMiddleware);

    // 3. Core Navigation & Authentication Commands
    bot.command('start', startHandler);
    bot.command('register', registerHandler);
    bot.command('login', loginHandler);
    bot.command('logout', logoutHandler);
    bot.command('menu', menuHandler);
    bot.command('forms', formsHandler);
    bot.command('form', formsHandler);
    bot.command('profile', profileHandler);
    bot.command('language', languageCommandHandler);
    bot.command('lang', languageCommandHandler);
    bot.command('help', helpHandler);
    bot.command('social', channelsHandler);
    bot.command('channels', channelsHandler);
    bot.command('channel', channelsHandler);

    // 4. Built-in AI Assistant & Tutor Commands
    bot.command('ai', aiCommandHandler);
    bot.command('ask', aiCommandHandler);

    // 5. Direct Messaging, Administrator Contact & Support Commands
    bot.command('contact', contactHandler);
    bot.command('support', supportCommandHandler);
    bot.command('message', supportCommandHandler);
    bot.command('adminreply', adminReplyCommandHandler);
    bot.command('cancel', async (ctx, next) => {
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

    // 6. Student Academic Results Commands
    bot.command('result', checkResultPromptHandler);
    bot.command('results', checkResultPromptHandler);
    bot.command('checkresult', checkResultPromptHandler);

    // 7. Ethiopian University CS Education Center Commands
    bot.command('education', educationHandler);
    bot.command('universities', universitiesHandler);
    bot.command('courses', coursesHandler);
    bot.command('materials', materialsHandler);
    bot.command('practice', practiceHandler);
    bot.command('projects', projectsHandler);
    bot.command('tutor', tutorHandler);

    // 8. Football Center Commands
    bot.command('football', footballMenuHandler);
    bot.command('scores', footballMenuHandler);
    bot.command('standings', footballMenuHandler);
    bot.command('fixtures', footballMenuHandler);
    bot.command('live', (ctx) => leagueLiveMatchesHandler(ctx, 'all'));
    bot.command('footballalerts', (ctx) => footballAlertsMenuHandler(ctx, false));
    bot.command('alerts', (ctx) => footballAlertsMenuHandler(ctx, false));

    // 9. Explicit & Inline Keyboard Action Callbacks
    bot.action(['login', 'dashboard_login', 'auth_login', 'menu_login'], loginHandler);
    bot.action(['register', 'auth_register', 'menu_register'], registerHandler);
    bot.action(['logout', 'auth_logout'], logoutHandler);
    bot.action(['ai', 'menu_ai', 'ask_ai'], aiCommandHandler);
    bot.action('ai_cancel', aiCancelHandler);
    bot.action(['contact', 'menu_contact'], contactHandler);
    bot.action(['channels', 'menu_channels', 'social', 'menu_social'], channelsHandler);
    bot.action(['support', 'direct_support', 'menu_support', 'support_start'], supportCommandHandler);
    bot.action('support_cancel', supportCancelHandler);
    bot.action(['result', 'menu_result', 'check_result', 'edu_result'], checkResultPromptHandler);
    bot.action('result_cancel', resultCancelHandler);
    bot.action(['football', 'menu_football', 'fb_menu'], footballMenuHandler);
    bot.action(['live', 'fb_live', 'fb_live_all'], (ctx) => leagueLiveMatchesHandler(ctx, 'all'));
    bot.action(/^fb_/, footballCallbackHandler);
    bot.action(/^form_/, formCallbackHandler);
    bot.action(/^admin_/, adminActionHandler);
    bot.action(/^menu_/, menuActionHandler);
    bot.action(/^auth_/, authActionHandler);
    bot.action(/^lang_(om|am|en)$/, languageCallbackHandler);
    bot.action(/^edu_/, educationCallbackHandler);

    // 10. Button Text & Reply Keyboard Matchers
    bot.hears(/^(🔐\s*)?dashboard\s*login$/i, loginHandler);
    bot.hears(/^(🔐\s*)?login$/i, loginHandler);
    bot.hears(/^(📝\s*)?register(\s*account)?$/i, registerHandler);
    bot.hears(/^(🤖\s*)?(ai(\s*assistant)?|ask\s*ai)$/i, aiCommandHandler);
    bot.hears(/^(📞\s*)?(contact(\s*admin)?)$/i, contactHandler);
    bot.hears(/^(📢\s*)?channels?(\s*(&|and)?\s*repos?)?$/i, channelsHandler);
    bot.hears(/^(💬\s*)?(direct\s*)?support$/i, supportCommandHandler);
    bot.hears(/^(📊\s*|🎓\s*)?(check\s*)?results?$/i, checkResultPromptHandler);
    bot.hears(/^(⚽\s*)?football(\s*center)?$/i, footballMenuHandler);
    bot.hears(/^(🔴\s*)?live(\s*(matches|scores?))?$/i, (ctx) => leagueLiveMatchesHandler(ctx, 'all'));
    bot.hears(/^(⚽\s*)?(live\s*)?scores?$/i, (ctx) => leagueLiveMatchesHandler(ctx, 'all'));
    bot.hears(/^(📊\s*)?standings?$/i, footballMenuHandler);
    bot.hears(/^(🎓\s*)?(cs\s*)?education(\s*center)?$/i, educationHandler);
    bot.hears(/^(📋\s*)?(dynamic\s*)?forms?$/i, formsHandler);
    bot.hears(/^(👤\s*)?(my\s*)?profile$/i, profileHandler);
    bot.hears(/^(🎛️\s*)?(main\s*)?menu$/i, menuHandler);
    bot.hears(/^(🌐\s*)?(change\s*)?language$/i, languageCommandHandler);
    bot.hears(/^(📖\s*)?help(\s*guide)?$/i, helpHandler);
    bot.hears(/^(🔗\s*)?social(\s*links)?$/i, channelsHandler);
    bot.hears(/^(❌\s*)?cancel$/i, async (ctx, next) => {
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

      return next();
    });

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
        await bot.telegram.setWebhook(webhookEndpoint, {
          drop_pending_updates: false,
        });
        console.log(`✅ [Telegram Bot] Webhook successfully registered for @${bot.botInfo?.username} with Telegram servers.`);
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
          },
          () => {
            console.log(`🤖 [Telegram Bot] Long-polling successfully launched for @${bot.botInfo?.username || 'bot'} and listening for updates.`);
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
  await bot.telegram.setWebhook(endpoint, { drop_pending_updates: false });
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
};
