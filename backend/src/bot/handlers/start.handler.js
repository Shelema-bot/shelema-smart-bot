const { getLanguageKeyboard } = require('../keyboards/language.keyboard');

/**
 * Handle /start command
 */
const startHandler = async (ctx) => {
  const welcomeText = ctx.t ? ctx.t('welcome') : '👋 Welcome to Shelema Smart Bot!';
  const chooseLangText = ctx.t ? ctx.t('chooseLanguage') : '🌐 Please select your language:';

  await ctx.replyWithMarkdown(welcomeText);
  await ctx.reply(chooseLangText, getLanguageKeyboard());
};

module.exports = startHandler;
