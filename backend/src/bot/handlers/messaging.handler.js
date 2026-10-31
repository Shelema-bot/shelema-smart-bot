const { Markup } = require('telegraf');
const messagingService = require('../../services/messaging.service');
const User = require('../../models/User');
const config = require('../../config/env');

/**
 * Handle Direct Support command or button click
 * Triggers interactive prompt for user input or dispatches inline message arguments
 */
const supportCommandHandler = async (ctx) => {
  // Clear button loading animation silently
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Extract content if user typed e.g. "/support My problem..." or "/message help"
  let content = '';
  if (ctx.message && ctx.message.text) {
    const raw = ctx.message.text.trim();
    if (/^\/(support|message)/i.test(raw)) {
      content = raw.replace(/^\/(support|message)(@\w+)?\s*/i, '').trim();
    }
  }

  // If message content was provided alongside the command, dispatch immediately
  if (content) {
    try {
      await messagingService.sendMessageFromUser({
        user: ctx.user,
        telegramChatId: ctx.chat ? ctx.chat.id : ctx.from.id,
        content,
        telegramMessageId: ctx.message ? ctx.message.message_id : null,
      });

      if (ctx.session) {
        delete ctx.session.step;
      }

      const confirmation = [
        '✅ *Support Inquiry Dispatched!*',
        '',
        'Your message has been delivered directly to the administration dashboard.',
        'Our support team will reply back to you right here in this chat.',
      ].join('\n');

      const keyboard = Markup.inlineKeyboard([
        [
          Markup.button.callback('🎛️ Main Menu', 'menu_main'),
          Markup.button.callback('💬 Send Another Message', 'menu_support'),
        ],
      ]);

      return await ctx.replyWithMarkdown(confirmation, keyboard);
    } catch (error) {
      console.error('❌ [Messaging Error]:', error);
      return await ctx.reply('⚠️ Failed to dispatch message. Please try again later.');
    }
  }

  // If clicked via button or typed without arguments, open interactive direct support mode
  if (ctx.session) {
    ctx.session.step = 'awaiting_support_message';
  }

  const promptText = [
    '💬 *Direct Administrator Support Desk*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Our support team is available to assist you with:',
    '• University courses, study notes & past exams',
    '• Bot features, account login & navigation',
    '• General academic questions & feedback',
    '',
    '✍️ *Please type your support message or question below and send it.*',
    'Your message will be delivered straight to our admin inbox.',
    '',
    '📞 *Official Community & Support Links:*',
    '• Discussion & Updates: [Online Haramay Telegram](https://t.me/onlineharamay)',
    '• Direct Administrator: @shelemaagari',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('❌ Cancel', 'support_cancel'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(promptText, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...keyboard,
      });
      return;
    } catch (e) {
      // If message cannot be edited, fallback to fresh reply
    }
  }

  return await ctx.replyWithMarkdown(promptText, {
    disable_web_page_preview: true,
    ...keyboard,
  });
};

/**
 * Handle text input when user is awaiting support message
 */
const supportTextHandler = async (ctx) => {
  const content = ctx.message?.text?.trim() || '';
  if (!content) return;

  try {
    await messagingService.sendMessageFromUser({
      user: ctx.user,
      telegramChatId: ctx.chat ? ctx.chat.id : ctx.from.id,
      content,
      telegramMessageId: ctx.message ? ctx.message.message_id : null,
    });

    if (ctx.session) {
      delete ctx.session.step;
    }

    const cleanContent = content.replace(/[_*`\[\]]/g, ' ');

    const confirmation = [
      '✅ *Support Message Dispatched!*',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
      `Your inquiry has been sent to our administrator inbox:`,
      `> "${cleanContent}"`,
      '',
      'You will receive an official response right here in this chat as soon as an administrator reviews it.',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
        Markup.button.callback('💬 Send Another Message', 'menu_support'),
      ],
      [Markup.button.callback('🎓 CS Education Center', 'menu_edu')],
    ]);

    await ctx.replyWithMarkdown(confirmation, keyboard);
  } catch (error) {
    console.error('❌ [Messaging Error]:', error);
    await ctx.reply('⚠️ Failed to dispatch message. Please try again later.');
  }
};

/**
 * Handle Cancel Support Action
 */
const supportCancelHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('Support request cancelled');
    } catch (e) {}
  }

  if (ctx.session) {
    delete ctx.session.step;
  }

  const text = '❌ *Direct Support Session Closed.*\n\nYou can contact support at any time from the main menu.';
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🎛️ Open Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(text, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  await ctx.replyWithMarkdown(text, keyboard);
};

/**
 * Handle /adminreply command (Admin replying to a user from Telegram)
 */
const adminReplyCommandHandler = async (ctx) => {
  if (!ctx.user || ctx.user.role !== 'admin') {
    return ctx.reply('⛔ This command is restricted to administrators.');
  }

  const text = ctx.message?.text || '';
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

/**
 * Handle /contact command or "📞 Contact Admin" button
 * Fetches administrator profile from MongoDB Atlas and displays direct support routing
 */
const contactHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  let adminUser = null;
  try {
    adminUser = await User.findOne({ role: 'admin' }).lean();
  } catch (err) {
    console.warn('⚠️ [Contact Handler] Admin lookup note:', err.message);
  }

  const adminName = adminUser?.firstName
    ? `${adminUser.firstName} ${adminUser.lastName || ''}`.trim()
    : 'Shelema Agari';
  const adminEmail = adminUser?.email || config.auth?.adminEmail || 'shelemaagari@gmail.com';
  const adminUsername = adminUser?.username ? `@${adminUser.username}` : '@shelemaagari';
  const portfolioUrl = config.social?.portfolioUrl || 'https://shelema-bot.github.io/portfolio/';
  const telegramChannel = config.social?.telegramChannelUrl || 'https://t.me/ijoolleeortodoksii';
  const communityGroup = 'https://t.me/onlineharamay';

  const textLines = [
    '📞 *ADMINISTRATOR CONTACT & SUPPORT ROUTING*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Reach out directly to the platform administrator and support team:',
    '',
    `👤 *Lead Administrator:* ${adminName}`,
    `📧 *Official Email:* \`${adminEmail}\``,
    `💬 *Direct Telegram Handle:* ${adminUsername}`,
    `📢 *Official Announcements:* [@ijoolleeortodoksii](${telegramChannel})`,
    `👥 *Student Support Forum:* [@onlineharamay](${communityGroup})`,
    `🌐 *Portfolio & Profile:* [shelema-bot.github.io](${portfolioUrl})`,
    '',
    '🛠️ *Support Routing Options:*',
    '• ✍️ Send a direct ticket: Click *💬 Message Support* or type `/support <message>`',
    '• 🤖 Quick AI answers: Use `/ai <question>` for instant automated assistance',
    '• 📋 Report an issue or feedback: Use `/forms`',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ];

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('💬 Message Support', 'menu_support'),
      Markup.button.url('✈️ Direct Chat', `https://t.me/${adminUsername.replace('@', '')}`),
    ],
    [
      Markup.button.callback('📢 Channels & Repos', 'menu_channels'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  const messageText = textLines.join('\n');

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(messageText, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        ...keyboard,
      });
      return;
    } catch (e) {}
  }

  return await ctx.replyWithMarkdown(messageText, {
    disable_web_page_preview: true,
    ...keyboard,
  });
};

module.exports = {
  supportCommandHandler,
  supportTextHandler,
  supportCancelHandler,
  adminReplyCommandHandler,
  contactHandler,
};
