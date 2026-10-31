const { Markup } = require('telegraf');
const aiTutorService = require('../../services/aiTutor.service');
const User = require('../../models/User');

/**
 * Handle /ai command or "🤖 AI Assistant" button
 * Supports both direct prompt (/ai what is quicksort?) and interactive mode
 */
const aiCommandHandler = async (ctx) => {
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery();
    } catch (e) {}
  }

  // Extract query if typed: "/ai what is recursion?"
  let query = '';
  if (ctx.message && ctx.message.text) {
    const raw = ctx.message.text.trim();
    if (/^\/ai/i.test(raw)) {
      query = raw.replace(/^\/ai(@\w+)?\s*/i, '').trim();
    }
  }

  const telegramId = String(ctx.from?.id || '');
  let userLang = ctx.user?.language || 'en';
  if (!ctx.user && telegramId) {
    const u = await User.findOne({ telegramId }).select('language');
    if (u?.language) userLang = u.language;
  }

  // If query is provided with command, answer directly
  if (query) {
    return processAiQuery(ctx, query, userLang);
  }

  // Otherwise, enter conversational interactive AI prompt mode
  if (ctx.session) {
    ctx.session.step = 'awaiting_ai_query';
  }

  const welcomeText = [
    '🤖 *Shelema AI Assistant & Tutor*',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
    'I am your AI study companion and smart assistant. You can ask me anything about:',
    '• 💻 Computer Science, programming, and algorithms',
    '• 📚 University curriculum, study notes, and exam prep',
    '• ⚽ Football statistics and platform navigation',
    '• 🌐 Explanations in *English*, *Afaan Oromoo*, and *Amharic*',
    '',
    '✍️ *Type your question or prompt below and send it:*',
    '_(Or use `/ai <question>` anywhere in chat)_',
    '━━━━━━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback('❌ Cancel', 'ai_cancel'),
      Markup.button.callback('🎛️ Main Menu', 'menu_main'),
    ],
  ]);

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(welcomeText, { parse_mode: 'Markdown', ...keyboard });
      return;
    } catch (e) {}
  }

  return ctx.replyWithMarkdown(welcomeText, keyboard);
};

/**
 * Core processor for AI prompt query
 */
const processAiQuery = async (ctx, query, language = 'en') => {
  try {
    if (ctx.sendChatAction) {
      await ctx.sendChatAction('typing').catch(() => {});
    }

    const waitMsg = await ctx.reply('🤔 _Consulting Shelema AI Assistant..._', {
      parse_mode: 'Markdown',
    });

    const aiResponse = await aiTutorService.askTutor({
      query,
      language,
      conversationHistory: ctx.session?.aiHistory || [],
    });

    const rawAnswer = aiResponse?.answer || 'I could not generate an answer at this time. Please try again.';

    // Store history in session for context retention
    if (ctx.session) {
      if (!Array.isArray(ctx.session.aiHistory)) {
        ctx.session.aiHistory = [];
      }
      ctx.session.aiHistory.push({ role: 'user', content: query });
      ctx.session.aiHistory.push({ role: 'assistant', content: rawAnswer });
      if (ctx.session.aiHistory.length > 6) {
        ctx.session.aiHistory = ctx.session.aiHistory.slice(-6);
      }
      // Keep session in awaiting_ai_query so user can ask follow-ups seamlessly
      ctx.session.step = 'awaiting_ai_query';
    }

    const header = `🤖 *AI Assistant Response:*\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    const footer = `\n━━━━━━━━━━━━━━━━━━━━━━━━━\n✍️ _Type another question below, or use the menu:_`;

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('💬 Ask Another', 'menu_ai'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
    ]);

    // Telegraf markdown message length safety (max 4096 chars)
    let fullText = `${header}${rawAnswer}${footer}`;
    if (fullText.length > 4000) {
      fullText = `${header}${rawAnswer.slice(0, 3800)}...\n\n_(Truncated for Telegram message limit)_${footer}`;
    }

    try {
      await ctx.telegram.deleteMessage(ctx.chat.id, waitMsg.message_id).catch(() => {});
    } catch (e) {}

    return await ctx.replyWithMarkdown(fullText, keyboard).catch(async () => {
      // Fallback without markdown parsing if response has special unescaped markdown chars
      return await ctx.reply(`${rawAnswer}\n\nType another question or return to main menu:`, keyboard);
    });
  } catch (err) {
    console.error('❌ [AI Handler Error]:', err.message);
    return ctx.reply('⚠️ The AI Assistant encountered an error. Please try again later.');
  }
};

/**
 * Handle conversational text input when awaiting AI query
 */
const aiTextHandler = async (ctx) => {
  const text = ctx.message?.text?.trim() || '';
  if (!text) return;

  const userLang = ctx.user?.language || 'en';
  return processAiQuery(ctx, text, userLang);
};

/**
 * Handle AI cancel action
 */
const aiCancelHandler = async (ctx) => {
  if (ctx.session) {
    delete ctx.session.step;
  }
  if (ctx.callbackQuery) {
    try {
      await ctx.answerCbQuery('AI query cancelled');
    } catch (e) {}
  }

  const cancelText = '❌ *AI Assistant session closed.*\n\nYou can ask a question anytime using `/ai <question>` or via the main menu.';
  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback('🎛️ Main Menu', 'menu_main')],
  ]);

  if (ctx.callbackQuery) {
    try {
      return await ctx.editMessageText(cancelText, { parse_mode: 'Markdown', ...keyboard });
    } catch (e) {}
  }
  return ctx.replyWithMarkdown(cancelText, keyboard);
};

module.exports = {
  aiCommandHandler,
  aiTextHandler,
  aiCancelHandler,
  processAiQuery,
};
