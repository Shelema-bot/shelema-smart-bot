const { Markup } = require('telegraf');
const config = require('../../config/env');

/**
 * Handle /social command
 */
const socialHandler = async (ctx) => {
  const buttons = [];

  if (config.social.portfolioUrl) {
    buttons.push([Markup.button.url('🌐 Portfolio Website', config.social.portfolioUrl)]);
  }
  if (config.social.githubUrl) {
    buttons.push([Markup.button.url('💻 GitHub Profile', config.social.githubUrl)]);
  }
  if (config.social.telegramChannelUrl) {
    buttons.push([Markup.button.url('📢 Telegram Channel', config.social.telegramChannelUrl)]);
  }
  if (config.social.tiktokUrl) {
    buttons.push([Markup.button.url('🎵 TikTok', config.social.tiktokUrl)]);
  }
  if (config.social.facebookUrl) {
    buttons.push([Markup.button.url('📘 Facebook', config.social.facebookUrl)]);
  }
  if (config.social.linkedinUrl) {
    buttons.push([Markup.button.url('💼 LinkedIn', config.social.linkedinUrl)]);
  }
  if (config.social.youtubeUrl) {
    buttons.push([Markup.button.url('▶️ YouTube', config.social.youtubeUrl)]);
  }

  const message = [
    '✨ *Official Social Media & Portfolio*',
    'Connect with Shelema across all supported platforms:',
  ].join('\n\n');

  await ctx.replyWithMarkdown(message, Markup.inlineKeyboard(buttons));
};

module.exports = socialHandler;
