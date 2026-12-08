const { Markup } = require('telegraf');
const config = require('../../config/env');
const SystemSetting = require('../../models/SystemSetting');
const requireAdmin = require('../middlewares/requireAdmin.middleware');

/**
 * Handle /channels and /social commands (Restricted to Administrators only)
 * Returns structured channels, community groups, resource repositories, and portfolio links
 */
const channelsHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Enforce strict administrator-only lockdown
  let isAuthorized = false;
  await requireAdmin(ctx, () => {
    isAuthorized = true;
  });

  if (!isAuthorized) {
    return;
  }

  let social = config.social;
  try {
    const globalSettings = await SystemSetting.getGlobalSettings();
    if (globalSettings && globalSettings.socialLinks) {
      social = { ...config.social, ...globalSettings.socialLinks.toObject?.() || globalSettings.socialLinks };
    }
  } catch (e) {
    // Fallback to env config if DB unavailable
  }

  const buttons = [
    [
      Markup.button.url('📢 Official Telegram Channel', social.telegramChannelUrl || 'https://t.me/ijoolleeortodoksii'),
      Markup.button.url('👥 Community Chat', social.communityUrl || 'https://t.me/onlineharamay'),
    ],
    [
      Markup.button.url('💻 GitHub Organization', social.githubUrl || 'https://github.com/Shelema-bot'),
      Markup.button.url('📦 Bot Repository', social.botRepoUrl || 'https://github.com/Shelema-bot/shelema-smart-bot'),
    ],
    [
      Markup.button.url('🌐 Portfolio Platform', social.portfolioUrl || 'https://shelema-bot.github.io/portfolio/'),
      Markup.button.url('🚀 Web Dashboard', 'https://shelema-smart-bot.onrender.com'),
    ],
  ];

  const socialRow = [];
  if (social.tiktokUrl) {
    socialRow.push(Markup.button.url('🎵 TikTok', social.tiktokUrl));
  }
  if (social.facebookUrl) {
    socialRow.push(Markup.button.url('📘 Facebook', social.facebookUrl));
  }
  if (social.linkedinUrl) {
    socialRow.push(Markup.button.url('💼 LinkedIn', social.linkedinUrl));
  }
  if (social.youtubeUrl) {
    socialRow.push(Markup.button.url('▶️ YouTube', social.youtubeUrl));
  }
  if (socialRow.length > 0) {
    buttons.push(socialRow);
  }

  buttons.push([
    Markup.button.callback('📞 Contact Admin', 'menu_contact'),
    Markup.button.callback('🎛️ Main Menu', 'menu_main'),
  ]);

  const message = [
    '📢 *OFFICIAL PROJECT CHANNELS & REPOSITORIES*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Stay connected with official announcements, developer resources, and community forums:',
    '',
    '📡 *Telegram Channels & Communities:*',
    '• 📢 *Official Channel:* [@ijoolleeortodoksii](https://t.me/ijoolleeortodoksii) — News & announcements',
    '• 👥 *Campus Community:* [@onlineharamay](https://t.me/onlineharamay) — Student discussions & help',
    '• 📚 *CS Exit Exam Channel:* [@Ethiopian\\_CS\\_Exit\\_Exam](https://t.me/Ethiopian_CS_Exit_Exam) — Curricula & exam guides',
    '',
    '💻 *Code Repositories & Development:*',
    '• 🛠️ *GitHub Profile:* [github.com/Shelema-bot](https://github.com/Shelema-bot)',
    '• 📦 *Source Code:* [Shelema Smart Bot on GitHub](https://github.com/Shelema-bot/shelema-smart-bot)',
    '',
    '🌐 *Web & Portals:*',
    '• 🚀 *Cloud Web Service:* [shelema-smart-bot.onrender.com](https://shelema-smart-bot.onrender.com)',
    '• 🌍 *Personal Portfolio:* [shelema-bot.github.io/portfolio](https://shelema-bot.github.io/portfolio/)',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Tap any button below to visit directly:',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard(buttons);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...keyboard,
      });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(message, {
    disable_web_page_preview: true,
    ...keyboard,
  });
};

const socialHandler = channelsHandler;

module.exports = {
  channelsHandler,
  socialHandler,
};
