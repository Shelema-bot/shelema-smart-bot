const { Telegraf } = require('telegraf');
const config = require('../config/env');
const userSessionMiddleware = require('./middlewares/userSession.middleware');
const {
  startHandler,
  registerHandler,
  loginHandler,
  menuHandler,
  formsHandler,
  menuActionHandler,
} = require('./handlers/core.handler');
const { languageCommandHandler, languageCallbackHandler } = require('./handlers/language.handler');
const profileHandler = require('./handlers/profile.handler');
const socialHandler = require('./handlers/social.handler');
const helpHandler = require('./handlers/help.handler');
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
  adminReplyCommandHandler,
} = require('./handlers/messaging.handler');

let bot = null;

const initBot = async () => {
  if (!config.telegram.botToken) {
    console.warn('⚠️  [Telegram Bot] TELEGRAM_BOT_TOKEN is not configured.');
    console.warn('ℹ️  Add your bot token to backend/.env to activate the Telegram bot service.');
    return null;
  }

  try {
    bot = new Telegraf(config.telegram.botToken);

    // Global session & user auto-registration middleware
    bot.use(userSessionMiddleware);

    // 1. Core Navigation & Account Commands
    bot.command('start', startHandler);
    bot.command('register', registerHandler);
    bot.command('login', loginHandler);
    bot.command('menu', menuHandler);
    bot.command('forms', formsHandler);
    bot.command('form', formsHandler);
    bot.command('profile', profileHandler);
    bot.command('language', languageCommandHandler);
    bot.command('lang', languageCommandHandler);
    bot.command('help', helpHandler);
    bot.command('social', socialHandler);

    // 2. Direct Messaging / Support Commands
    bot.command('support', supportCommandHandler);
    bot.command('message', supportCommandHandler);
    bot.command('adminreply', adminReplyCommandHandler);

    // 3. Ethiopian University CS Education Center Commands
    bot.command('education', educationHandler);
    bot.command('universities', universitiesHandler);
    bot.command('courses', coursesHandler);
    bot.command('materials', materialsHandler);
    bot.command('practice', practiceHandler);
    bot.command('projects', projectsHandler);
    bot.command('tutor', tutorHandler);

    // 4. Inline Keyboard Action Callbacks
    bot.action(/^menu_/, menuActionHandler);
    bot.action(/^lang_(om|am|en)$/, languageCallbackHandler);
    bot.action(/^edu_/, educationCallbackHandler);

    // 5. Catch-all for any unhandled callback queries to guarantee buttons don't spin/timeout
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

    // 6. Webhook Mode vs Long-Polling Mode
    const rawWebhook = config.telegram.webhookUrl ? config.telegram.webhookUrl.trim() : '';
    const isWebhookMode = Boolean(rawWebhook);

    if (isWebhookMode) {
      let webhookEndpoint = rawWebhook;
      if (!webhookEndpoint.endsWith('/telegram-webhook')) {
        webhookEndpoint = `${webhookEndpoint.replace(/\/$/, '')}/telegram-webhook`;
      }

      console.log(`📡 [Telegram Bot] Configuring Webhook mode: ${webhookEndpoint}`);
      try {
        await bot.telegram.setWebhook(webhookEndpoint, {
          drop_pending_updates: false,
        });
        console.log(`✅ [Telegram Bot] Webhook successfully registered with Telegram servers.`);
      } catch (webhookErr) {
        console.error(`❌ [Telegram Bot] Failed to register webhook:`, webhookErr.message);
      }
      // DO NOT call bot.launch() here to prevent 409 Conflict with Webhook
    } else {
      // Local development polling: first remove any active webhook to prevent 409 Conflict
      try {
        await bot.telegram.deleteWebhook({ drop_pending_updates: true });
      } catch (delErr) {
        // Ignore deletion errors if no webhook was registered
      }

      bot
        .launch({
          dropPendingUpdates: true,
        })
        .then(() => {
          console.log('🤖 [Telegram Bot] Long-polling successfully launched and listening for updates.');
        })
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

const stopBot = () => {
  if (bot) {
    console.log('🛑 [Telegram Bot] Stopping bot...');
    bot.stop('SIGTERM');
  }
};

module.exports = {
  bot,
  initBot,
  getBot,
  stopBot,
};
