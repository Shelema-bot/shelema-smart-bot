const { Markup } = require('telegraf');
const config = require('../../config/env');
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

  const buttons = [
    [
      Markup.button.url('📢 Official Telegram Channel', config.social.telegramChannelUrl || 'https://t.me/ijoolleeortodoksii'),
      Markup.button.url('👥 Community Chat', 'https://t.me/onlineharamay'),
    ],
    [
      Markup.button.url('💻 GitHub Organization', config.social.githubUrl || 'https://github.com/Shelema-bot'),
      Markup.button.url('📦 Bot Repository', 'https://github.com/Shelema-bot/shelema-smart-bot'),
    ],
    [
      Markup.button.url('🌐 Portfolio Platform', config.social.portfolioUrl || 'https://shelema-bot.github.io/portfolio/'),
      Markup.button.url('🚀 Web Dashboard', 'https://shelema-smart-bot.onrender.com'),
    ],
  ];

  const socialRow = [];
  if (config.social.tiktokUrl) {
    socialRow.push(Markup.button.url('🎵 TikTok', config.social.tiktokUrl));
  }
  if (config.social.facebookUrl) {
    socialRow.push(Markup.button.url('📘 Facebook', config.social.facebookUrl));
  }
  if (config.social.linkedinUrl) {
    socialRow.push(Markup.button.url('💼 LinkedIn', config.social.linkedinUrl));
  }
  if (config.social.youtubeUrl) {
    socialRow.push(Markup.button.url('▶️ YouTube', config.social.youtubeUrl));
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
