const { Markup } = require('telegraf');
const messagingService = require('../../services/messaging.service');
const User = require('../../models/User');
const config = require('../../config/env');

/**
 * Handle /support or /message command from subscriber
 */
const supportCommandHandler = async (ctx) => {
  const text = ctx.message.text;
  const content = text.replace(/^\/(support|message)(@\w+)?\s*/i, '').trim();

  if (!content) {
    return ctx.replyWithMarkdown(
      '📩 *Direct Administrator Support Desk*\n\nUsage: `/support <your message or question here>`\n\nYour message will be delivered directly to the administration dashboard and designated staff will reply back to you here.'
    );
  }

  try {
    await messagingService.sendMessageFromUser({
      user: ctx.user,
      telegramChatId: ctx.chat.id,
      content,
      telegramMessageId: ctx.message.message_id,
    });

    await ctx.reply(
      '✅ *Message Delivered!*\nYour support inquiry has been forwarded to the administrator dashboard. You will receive a notification here once a reply is posted.',
      { parse_mode: 'Markdown' }
    );
  } catch (error) {
    console.error('❌ [Messaging Error]:', error);
    await ctx.reply('⚠️ Failed to dispatch message. Please try again later.');
  }
};

/**
 * Handle /adminreply command (Admin replying to a user from Telegram)
 */
const adminReplyCommandHandler = async (ctx) => {
  if (!ctx.user || ctx.user.role !== 'admin') {
    return ctx.reply('⛔ This command is restricted to administrators.');
  }

  const text = ctx.message.text;
  const match = text.match(/^\/adminreply\s+(\d+|[a-zA-Z0-9_-]+)\s+(.+)$/s);

  if (!match) {
    return ctx.replyWithMarkdown(
      'ℹ️ *Admin Reply Usage:*\n`/adminreply <telegramId> <your reply text>`\nExample: `/adminreply 123456789 Hello, your request has been approved!`'
    );
  }

  const targetTelegramId = match[1];
  const replyText = match[2];

  try {
    const targetUser = await User.findOne({ telegramId: targetTelegramId });
    if (!targetUser) {
      return ctx.reply(`❌ User with Telegram ID ${targetTelegramId} was not found.`);
    }

    // Deliver via Telegraf
    await ctx.telegram.sendMessage(
      targetTelegramId,
      `💬 *Official Reply from Administration:*\n\n${replyText}`,
      { parse_mode: 'Markdown' }
    );

    ctx.reply(`✅ Reply delivered successfully to ${targetUser.fullName} (\`${targetTelegramId}\`).`, {
      parse_mode: 'Markdown',
    });
  } catch (err) {
    ctx.reply(`❌ Delivery failed: ${err.message}`);
  }
};

module.exports = {
  supportCommandHandler,
  adminReplyCommandHandler,
};
