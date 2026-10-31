const { Markup } = require('telegraf');
const User = require('../../models/User');
const { getTranslation } = require('../../locales');

/**
 * Build inline keyboard with active language indicator and quick toggle
 */
const buildLanguageKeyboard = (currentLang = 'en') => {
  const isEn = currentLang === 'en';
  const isOm = currentLang === 'om';
  const isAm = currentLang === 'am';

  const toggleTarget = isOm ? 'en' : 'om';
  const toggleLabel = isOm ? '🇬🇧 Switch to English' : '🌳 Afaan Oromootti Jijjiiri';

  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        isEn ? '✅ 🇬🇧 English' : '🇬🇧 English',
        'lang_en'
      ),
      Markup.button.callback(
        isOm ? '✅ 🌳 Afaan Oromoo' : '🌳 Afaan Oromoo',
        'lang_om'
      ),
    ],
    [
      Markup.button.callback(
        isAm ? '✅ 🇪🇹 አማርኛ' : '🇪🇹 አማርኛ',
        'lang_am'
      ),
      Markup.button.callback(`🔄 ${toggleLabel}`, `lang_${toggleTarget}`),
    ],
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);
};

/**
 * Handle /language command or "🌐 Language" button
 */
const languageCommandHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  const telegramId = String(ctx.from?.id || '');
  let currentLang = ctx.user?.language || 'en';

  if (!ctx.user && telegramId) {
    try {
      const u = await User.findOne({ telegramId }).select('language');
      if (u?.language) currentLang = u.language;
    } catch (e) {}
  }

  const langNames = {
    en: '🇬🇧 English',
    om: '🌳 Afaan Oromoo',
    am: '🇪🇹 አማርኛ',
  };

  const currentLabel = langNames[currentLang] || '🇬🇧 English';

  const promptText = [
    '🌐 *LANGUAGE LOCALIZATION SETTINGS*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    `Current Active Language: *${currentLabel}*`,
    '',
    'Select your preferred interface language below to localize bot messages, buttons, and educational materials:',
    '',
    '• *English:* Global university & platform language',
    '• *Afaan Oromoo:* Barnoota fi tajaajila guutuu Afaan Oromootiin',
    '• *Amharic:* የትምህርት እና የቦት አገልግሎት በአማርኛ',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Preferences are saved instantly to your profile in MongoDB Atlas.',
  ].join('\n');

  const keyboard = buildLanguageKeyboard(currentLang);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(promptText, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(promptText, keyboard);
};

/**
 * Handle language selection callback queries (lang_om, lang_en, lang_am)
 */
const languageCallbackHandler = async (ctx) => {
  const data = ctx.callbackQuery?.data || '';
  const langCode = data.replace('lang_', '').trim();

  if (!['om', 'en', 'am'].includes(langCode)) {
    try {
      return await ctx.answerCbQuery('Unknown language selection');
    } catch (e) {
      return;
    }
  }

  const telegramId = String(ctx.from?.id || '');

  // 1. Update and persist preference in MongoDB Atlas
  try {
    if (telegramId) {
      await User.findOneAndUpdate(
        { telegramId },
        { language: langCode },
        { returnDocument: 'after', upsert: true }
      );
    }
    if (ctx.user) {
      ctx.user.language = langCode;
    }
    if (ctx.session) {
      ctx.session.language = langCode;
    }
  } catch (err) {
    console.error('❌ [Language Update Error]:', err.message);
  }

  const langConfirmations = {
    en: '✅ Language updated to *English* successfully!',
    om: '✅ Afaan filatame gara *Afaan Oromootti* jijjiirameera!',
    am: '✅ ቋንቋው በተሳካ ሁኔታ ወደ *አማርኛ* ተቀይሯል!',
  };

  try {
    await ctx.answerCbQuery(langCode === 'om' ? 'Afaan Oromoo filatameera!' : 'Language updated to English!');
  } catch (e) {}

  const successMessage = langConfirmations[langCode] || langConfirmations.en;
  const helpText = getTranslation(langCode, 'helpCommands') || 'Use /menu to navigate bot features.';

  const responseText = [
    successMessage,
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    helpText,
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(responseText, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(responseText, keyboard);
};

module.exports = {
  languageCommandHandler,
  languageCallbackHandler,
  buildLanguageKeyboard,
};
