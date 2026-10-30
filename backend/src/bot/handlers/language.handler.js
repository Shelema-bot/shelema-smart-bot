const { getLanguageKeyboard } = require('../keyboards/language.keyboard');
const { getTranslation } = require('../../locales');

/**
 * Handle /language command
 */
const languageCommandHandler = async (ctx) => {
  const chooseLangText = ctx.t ? ctx.t('chooseLanguage') : '🌐 Please select your preferred language:';
  await ctx.reply(chooseLangText, getLanguageKeyboard());
};

/**
 * Handle language selection callback queries (lang_om, lang_am, lang_en)
 */
const languageCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery.data;
  const langCode = data.replace('lang_', '');

  if (!['om', 'am', 'en'].includes(langCode)) {
    return ctx.answerCbQuery('Unknown language selection');
  }

  if (ctx.user) {
    ctx.user.language = langCode;
    await ctx.user.save();
  }

  await ctx.answerCbQuery();

  const successMessage = getTranslation(langCode, 'languageChanged');
  const helpText = getTranslation(langCode, 'helpCommands');

  await ctx.replyWithMarkdown(`${successMessage}\n\n${helpText}`);
};

module.exports = {
  languageCommandHandler,
  languageCallbackHandler,
};
