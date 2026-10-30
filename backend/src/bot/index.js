const { Telegraf } = require('telegraf');
const config = require('../config/env');
const userSessionMiddleware = require('./middlewares/userSession.middleware');
const startHandler = require('./handlers/start.handler');
const { languageCommandHandler, languageCallbackHandler } = require('./handlers/language.handler');
const profileHandler = require('./handlers/profile.handler');
const socialHandler = require('./handlers/social.handler');
const helpHandler = require('./handlers/help.handler');
const {
  educationHandler,
  universitiesHandler,
  coursesHandler,
  materialsHandler,
  practiceHandler,
  projectsHandler,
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

    // Commands
    bot.command('start', startHandler);
    bot.command('support', supportCommandHandler);
    bot.command('message', supportCommandHandler);
    bot.command('adminreply', adminReplyCommandHandler);
    bot.command('education', educationHandler);
    bot.command('universities', universitiesHandler);
    bot.command('courses', coursesHandler);
    bot.command('materials', materialsHandler);
    bot.command('practice', practiceHandler);
    bot.command('projects', projectsHandler);
    bot.command('tutor', tutorHandler);
    bot.command('language', languageCommandHandler);
    bot.command('lang', languageCommandHandler);
    bot.command('profile', profileHandler);
    bot.command('social', socialHandler);
    bot.command('help', helpHandler);

    // Inline callbacks
    bot.action(/^lang_(om|am|en)$/, languageCallbackHandler);
    bot.action(/^edu_/, educationCallbackHandler);

    // Error handling
    bot.catch((err, ctx) => {
      console.error(`❌ [Telegraf Error] for ${ctx.updateType}:`, err);
    });

    // Launch polling in background
    bot
      .launch({
        dropPendingUpdates: true,
      })
      .then(() => {
        console.log('🤖 [Telegram Bot] Successfully launched and listening for updates.');
      })
      .catch((err) => {
        console.error(`❌ [Telegram Bot] Failed to launch:`, err.message);
      });

    return bot;
  } catch (error) {
    console.error(`❌ [Telegram Bot] Initialization error:`, error.message);
    return null;
  }
};

const stopBot = () => {
  if (bot) {
    console.log('🛑 [Telegram Bot] Stopping bot...');
    bot.stop('SIGTERM');
  }
};

module.exports = {
  bot,
  initBot,
  stopBot,
};
