const { Markup } = require('telegraf');

/**
 * Returns inline keyboard for language selection
 */
const getLanguageKeyboard = () => {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('🌳 Afaan Oromo', 'lang_om'),
      Markup.button.callback('🇪🇹 አማርኛ', 'lang_am'),
    ],
    [Markup.button.callback('🇬🇧 English', 'lang_en')],
  ]);
};

module.exports = {
  getLanguageKeyboard,
};
