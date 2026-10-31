const { buildLanguageKeyboard } = require('../handlers/language.handler');

const getLanguageKeyboard = (currentLang = 'en') => {
  return buildLanguageKeyboard(currentLang);
};

module.exports = {
  getLanguageKeyboard,
};
