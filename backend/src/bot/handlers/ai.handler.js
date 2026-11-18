const { Markup } = require('telegraf');
const aiTutorService = require('../../services/aiTutor.service');
const AiEducationConversation = require('../../models/education/AiEducationConversation');
const User = require('../../models/User');

/**
 * Simple in-memory per-user rate limiter to protect the shared Gemini quota from
 * abuse. Generous window so legitimate study use (and the test suite) are unaffected.
 * Keyed by Telegram ID; resets with process restart.
 */
const AI_RATE_LIMIT_MAX = 30; // max requests per window per user
const AI_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10-minute rolling window
const aiUsageMap = new Map(); // telegramId -> number[] (timestamps)

const checkAiRateLimit = (telegramId) => {
  if (!telegramId) return { allowed: true };
  const now = Date.now();
  const windowStart = now - AI_RATE_LIMIT_WINDOW_MS;
  const recent = (aiUsageMap.get(telegramId) || []).filter((ts) => ts > windowStart);
  if (recent.length >= AI_RATE_LIMIT_MAX) {
    const retryInSec = Math.ceil((recent[0] + AI_RATE_LIMIT_WINDOW_MS - now) / 1000);
    aiUsageMap.set(telegramId, recent);
    return { allowed: false, retryInSec };
  }
  recent.push(now);
  aiUsageMap.set(telegramId, recent);
  return { allowed: true };
};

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

  // Extract query if typed: "/ai what is recursion?" or "/ask what is recursion?"
  let query = '';
  if (ctx.message && ctx.message.text) {
    const raw = ctx.message.text.trim();
    const match = raw.match(/^\/(?:ai|ask|gemini)(?:@\w+)?\s*(.*)$/is);
    if (match && match[1]) {
      query = match[1].trim();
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
    // Rate-limit check first so a throttled user never triggers a paid Gemini call
    const telegramId = String(ctx.from?.id || '');
    const rate = checkAiRateLimit(telegramId);
    if (!rate.allowed) {
      return ctx
        .replyWithMarkdown(
          `⏳ *Slow down a little.*\nYou've sent a lot of questions in a short time. Please wait about *${rate.retryInSec}s* before asking again.\n_This limit keeps the shared AI service available for everyone._`
        )
        .catch(() =>
          ctx.reply(`⏳ Slow down a little — please wait about ${rate.retryInSec}s before asking again.`)
        );
    }

    if (ctx.sendChatAction) {
      await ctx.sendChatAction('typing').catch(() => {});
    }

    let waitMsg = null;
    try {
      waitMsg = await ctx.reply('🤔 _Consulting Shelema AI Assistant..._', {
        parse_mode: 'Markdown',
      });
    } catch (e) {
      waitMsg = await ctx.reply('🤔 Consulting Shelema AI Assistant...').catch(() => null);
    }

    // Ground the assistant in the user's selected course/university when available,
    // so general /ai questions benefit from the same verified context as /tutor
    const courseId = ctx.user?.selectedCourse || null;
    const universityId = ctx.user?.selectedUniversity || null;

    const aiResponse = await aiTutorService.askTutor({
      query,
      courseId,
      universityId,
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

    // Persist the exchange to the user's AI conversation log so it survives restarts
    if (ctx.user?._id) {
      try {
        const filter = { user: ctx.user._id };
        // course: null matches both null and missing fields in MongoDB
        filter.course = courseId || null;

        let conversation = await AiEducationConversation.findOne(filter);
        if (!conversation) {
          conversation = new AiEducationConversation({
            user: ctx.user._id,
            course: courseId || undefined,
            university: universityId || undefined,
            language,
            messages: [],
          });
        }
        conversation.language = language;
        conversation.course = courseId || conversation.course || undefined;
        conversation.university = universityId || conversation.university || undefined;
        conversation.messages.push({ role: 'user', content: query, timestamp: new Date() });
        conversation.messages.push({
          role: 'assistant',
          content: rawAnswer,
          sourcesUsed: aiResponse.sourcesUsed || [],
          isGrounded: Boolean(aiResponse.isGrounded),
          timestamp: new Date(),
        });
        // Cap stored history to the most recent 50 messages to keep documents manageable
        if (conversation.messages.length > 50) {
          conversation.messages = conversation.messages.slice(-50);
        }
        await conversation.save();
      } catch (err) {
        console.warn('⚠️ [AI Handler] Could not persist AI conversation:', err.message);
      }
    }

    // Surface grounded sources and a grounding badge when verified context was used
    let groundingBadge = '';
    let sourcesBlock = '';
    if (aiResponse?.isGrounded) {
      groundingBadge = '📚 ';
    }
    if (Array.isArray(aiResponse?.sourcesUsed) && aiResponse.sourcesUsed.length > 0) {
      sourcesBlock = '\n\n📚 *Referenced Verified Sources:*';
      aiResponse.sourcesUsed.forEach((s) => {
        sourcesBlock += `\n• ${s.title || 'Untitled'} (${s.verificationStatus || 'verified'})`;
      });
    }

    const header = `${groundingBadge}🤖 *AI Assistant Response:*\n━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    const footer = `\n━━━━━━━━━━━━━━━━━━━━━━━━━\n✍️ _Type another question below, or use the menu:_`;

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.callback('💬 Ask Another', 'menu_ai'),
        Markup.button.callback('🎛️ Main Menu', 'menu_main'),
      ],
      [
        Markup.button.callback('❌ Cancel', 'ai_cancel'),
      ],
    ]);

    // Telegraf markdown message length safety (max 4096 chars)
    const sourcesPrefix = sourcesBlock ? sourcesBlock : '';
    let fullText = `${header}${rawAnswer}${sourcesPrefix}${footer}`;
    if (fullText.length > 4000) {
      const budget = 4000 - header.length - sourcesPrefix.length - footer.length - 60;
      const truncated = rawAnswer.slice(0, Math.max(200, budget));
      fullText = `${header}${truncated}...\n\n_(Truncated for Telegram message limit)_${sourcesPrefix}${footer}`;
    }

    try {
      if (waitMsg && waitMsg.message_id && ctx.chat) {
        await ctx.telegram.deleteMessage(ctx.chat.id, waitMsg.message_id).catch(() => {});
      }
    } catch (e) {}

    const safeFallbackAnswer =
      rawAnswer.length > 3900
        ? `${rawAnswer.slice(0, 3800)}...\n\n(Truncated for Telegram message limit)`
        : rawAnswer;

    return await ctx.replyWithMarkdown(fullText, keyboard).catch(async () => {
      // Fallback without markdown parsing if response has special unescaped markdown chars
      return await ctx.reply(
        `${safeFallbackAnswer}\n\nType another question or return to main menu:`,
        keyboard
      );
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
