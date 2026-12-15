const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const config = require('../config/env');

const BROKEN_MODEL_IDS = new Set([
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-latest',
  'gemini-1.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-flash-latest',
  'gemini-3.8-flash',
]);

const CONVERSATION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours in-memory context only
const MAX_HISTORY_TURNS = 8;
const MAX_CONVERSATIONS_CACHED = 500;
const AI_TIMEOUT_MS = 12000;

/**
 * Generates polite, natural, multilingual automatic replies for Telegram Business chats.
 * Conversation history is kept strictly in bounded in-memory TTL cache (not logged to disk/DB).
 */
class BusinessReplyService {
  constructor() {
    this.geminiApiKey = config.ai.geminiApiKey;
    const configuredModel = (config.ai.geminiModel || 'gemini-3.5-flash').trim();
    this.candidateModels = Array.from(
      new Set([configuredModel, 'gemini-3.5-flash', 'gemini-3.5-flash-lite'])
    ).filter((m) => !BROKEN_MODEL_IDS.has(m));
    this.geminiClient = this.geminiApiKey ? new GoogleGenerativeAI(this.geminiApiKey) : null;

    // Map<string, { updatedAt: number, turns: Array<{ role: 'user'|'assistant', content: string }> }>
    this.conversationCache = new Map();
  }

  /**
   * Lightweight heuristic language detector used for fallbacks and logging language codes
   * without storing message content.
   */
  detectLanguage(text = '', languageHint = '') {
    const clean = String(text || '').trim();
    if (!clean) {
      if (languageHint === 'am' || languageHint === 'om') return languageHint;
      return 'en';
    }

    // Ethiopic script -> Amharic
    if (/[\u1200-\u137F]/.test(clean)) {
      return 'am';
    }

    const lower = clean.toLowerCase();
    // Common Afaan Oromo words/greetings
    const oromoTokens = [
      'akkam',
      'ashamaa',
      'nagaa',
      'galatoomi',
      'galatoomaa',
      'maal',
      'maali',
      'maaliif',
      'eessa',
      'yoom',
      'fayyaa',
      'bultee',
      'ooltee',
      'nagaan',
      'jira',
      'jirtu',
      'hinga',
      'danda',
    ];
    if (oromoTokens.some((token) => new RegExp(`\\b${token}\\b`, 'i').test(lower))) {
      return 'om';
    }

    // Common Amharic transliterated greetings
    if (/\b(selam|tenayistilign|tena yistilign|endemin|ameseginalehu|dehna)\b/i.test(lower)) {
      return 'am';
    }

    if (languageHint === 'am' || languageHint === 'om') {
      return languageHint;
    }

    return 'en';
  }

  getHistory(cacheKey) {
    const entry = this.conversationCache.get(cacheKey);
    if (!entry) return [];
    if (Date.now() - entry.updatedAt > CONVERSATION_TTL_MS) {
      this.conversationCache.delete(cacheKey);
      return [];
    }
    return entry.turns;
  }

  recordTurn(cacheKey, userText, assistantText) {
    if (!cacheKey || !userText || !assistantText) return;
    const existing = this.getHistory(cacheKey);
    const updated = [
      ...existing,
      { role: 'user', content: userText.slice(0, 1000) },
      { role: 'assistant', content: assistantText.slice(0, 1000) },
    ].slice(-MAX_HISTORY_TURNS);

    if (this.conversationCache.size >= MAX_CONVERSATIONS_CACHED && !this.conversationCache.has(cacheKey)) {
      const oldestKey = this.conversationCache.keys().next().value;
      if (oldestKey) this.conversationCache.delete(oldestKey);
    }

    this.conversationCache.set(cacheKey, {
      updatedAt: Date.now(),
      turns: updated,
    });
  }

  clearHistory(cacheKey) {
    this.conversationCache.delete(cacheKey);
  }

  buildSystemPrompt({ ownerName, personality, customInstructions, senderName }) {
    const safeOwner = (ownerName || config.telegram.business?.ownerName || 'Shelema').trim();
    const safePersonality = (
      personality ||
      config.telegram.business?.personality ||
      'Warm, polite, concise, natural, and helpful personal assistant.'
    ).trim();
    const safeInstructions = (
      customInstructions ||
      config.telegram.business?.customInstructions ||
      ''
    ).trim();

    return [
      `You are an intelligent Telegram Business messaging assistant replying automatically on behalf of ${safeOwner}.`,
      `The person messaging you is ${senderName || 'a contact'} in a private 1-on-1 Telegram chat.`,
      '',
      `PERSONALITY & TONE:`,
      `${safePersonality}`,
      '',
      `CUSTOM OWNER INSTRUCTIONS & VERIFIED DETAILS:`,
      safeInstructions ||
        `No extra business catalog, prices, or schedule details were provided. Keep replies polite, general, and honest.`,
      '',
      `STRICT BEHAVIOR RULES:`,
      `1. Reply politely, naturally, and concisely (typically 1-4 sentences), like a thoughtful human assistant in Telegram.`,
      `2. LANGUAGE MATCHING: Detect the language and script of the incoming message and reply in that exact same language whenever possible (including English, Amharic / አማርኛ, Afaan Oromo, Arabic, French, etc.).`,
      `3. GREETINGS & COMMON QUESTIONS: Respond warmly to greetings and answer common questions clearly using only verified information.`,
      `4. CLARIFICATION: If the incoming message is vague, incomplete, or ambiguous (e.g., "?", "hi", "help", "how much?"), politely ask a brief clarifying question so you know how to help.`,
      `5. DO NOT INVENT INFORMATION: Never fabricate prices, phone numbers, emails, meeting times, promises, links, or facts that are not explicitly given in the Custom Owner Instructions or conversation. If a question requires ${safeOwner}'s personal decision or details you do not have, say honestly that you do not have that detail yet and that ${safeOwner} will follow up personally.`,
      `6. NO PROMOTIONS OR BOT BOILERPLATE: Do not send unsolicited promotional offers, spam, or robotic footers/menus.`,
    ].join('\n');
  }

  /**
   * Smart deterministic fallback used when AI providers are unconfigured, rate-limited,
   * or temporarily unreachable, or when a message is purely punctuation/non-text.
   */
  buildFallbackReply({ text, language, ownerName, isNonText = false }) {
    const safeOwner = (ownerName || 'Shelema').trim();
    const clean = String(text || '').trim();
    const lower = clean.toLowerCase();

    if (isNonText) {
      if (language === 'am') {
        return `ሰላም! መልዕክትዎ ደርሷል። እባክዎ ጥያቄዎን ወይም ጉዳይዎን በጽሑፍ ይላኩልኝ፣ በተቻለ ፍጥነት እረዳዎታለሁ።`;
      }
      if (language === 'om') {
        return `Akkam! Ergaan keessan nu qaqqabeera. Akka isiniif gargaaruuf maaloo gaaffii ykn dhimma keessan barreeffamaan nuuf ergaa.`;
      }
      return `Hi! Thanks for your message. Could you please send your question or request as text so I can help you right away?`;
    }

    // Punctuation-only or super vague single-character messages
    if (!clean || /^[?.!,\s…]+$/.test(clean)) {
      if (language === 'am') {
        return `ሰላም! እንዴት ልረዳዎት እችላለሁ? እባክዎ ጥያቄዎን በአጭሩ ይግለጹልኝ።`;
      }
      if (language === 'om') {
        return `Akkam! Maal isiniif gargaaruu danda'a? Maaloo dhimma keessan gabaabinaan naaf ibsaa.`;
      }
      return `Hello! How can I help you today? Feel free to share a few details about what you need.`;
    }

    // Greetings
    if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|greetings|yo|hola|salam|selam|akkam|ashamaa)[!.,\s]*$/i.test(lower)) {
      if (language === 'am') {
        return `ሰላም! የ${safeOwner} ረዳት ነኝ። ዛሬ በምን ልረዳዎት እችላለሁ?`;
      }
      if (language === 'om') {
        return `Akkam jirtu! Ani gargaaraa ${safeOwner} ti. Har'a maal isiniif gargaaruu danda'a?`;
      }
      return `Hello! I'm ${safeOwner}'s smart assistant. How can I help you today?`;
    }

    // Thanks
    if (/^(thanks|thank\s*you|thx|ty|galatoomi|galatoomaa|ameseginalehu)[!.,\s]*$/i.test(lower)) {
      if (language === 'am') {
        return `ምንም አይደለም! ተጨማሪ ጥያቄ ካለዎት በነጻነት ይጠይቁ።`;
      }
      if (language === 'om') {
        return `Rakkoon hin jiru! Gaaffii dabalataa yoo qabaattan na gaafachuu dandeessu.`;
      }
      return `You're very welcome! Let me know if there's anything else I can help with.`;
    }

    // General fallback acknowledgment without inventing information
    if (language === 'am') {
      return `ሰላም! መልዕክትዎን ተቀብያለሁ። በአሁኑ ጊዜ ዝርዝር መረጃ ለመስጠት ባልችልም ${safeOwner} በቅርቡ መልስ ይሰጥዎታል። ተጨማሪ ዝርዝር ካለዎት እዚህ ይላኩልኝ።`;
    }
    if (language === 'om') {
      return `Akkam! Ergaan keessan na qaqqabeera. Odeeffannoo dabalataa yoo barbaachise ${safeOwner} dhiyootti isiniif deebisa. Dhimmi keessan maal akka ta'e dabalataan ibsuu yoo barbaaddan naaf barreessaa.`;
    }
    return `Thanks for reaching out! I've received your message on behalf of ${safeOwner}. Could you share a bit more detail about what you need, or ${safeOwner} will follow up with you shortly if personal confirmation is needed?`;
  }

  async callWithTimeout(promise, timeoutMs = AI_TIMEOUT_MS) {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async generateWithGemini({ systemPrompt, history, userText }) {
    if (!this.geminiClient) return null;

    let lastError = null;
    for (const modelCandidate of this.candidateModels) {
      try {
        const model = this.geminiClient.getGenerativeModel({
          model: modelCandidate,
          systemInstruction: systemPrompt,
        });

        const chat = model.startChat({
          history: history.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        });

        const result = await this.callWithTimeout(chat.sendMessage(userText));
        const reply = result?.response?.text?.()?.trim();
        if (reply) {
          return { text: reply, provider: 'gemini', model: modelCandidate };
        }
      } catch (err) {
        lastError = err;
        if (err.message && (err.message.includes('429') || err.message.toLowerCase().includes('quota'))) {
          break;
        }
      }
    }

    if (lastError) {
      console.warn(`⚠️ [BusinessReply] Gemini generation fallback triggered (${lastError.message}).`);
    }
    return null;
  }

  async generateWithOpenAI({ systemPrompt, history, userText }) {
    if (!config.ai.openaiApiKey) return null;

    try {
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: userText },
      ];

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: config.ai.openaiModel || 'gpt-4o-mini',
          messages,
          temperature: 0.5,
          max_tokens: 400,
        },
        {
          headers: {
            Authorization: `Bearer ${config.ai.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: AI_TIMEOUT_MS,
        }
      );

      const reply = response.data?.choices?.[0]?.message?.content?.trim();
      if (reply) {
        return { text: reply, provider: 'openai', model: config.ai.openaiModel || 'gpt-4o-mini' };
      }
    } catch (err) {
      console.warn(`⚠️ [BusinessReply] OpenAI generation fallback triggered (${err.message}).`);
    }
    return null;
  }

  /**
   * Generate an intelligent reply for a Telegram Business incoming message.
   */
  async generateReply({
    connectionId,
    chatId,
    senderName = '',
    text = '',
    languageHint = '',
    settings = null,
    isNonText = false,
  }) {
    const cleanText = String(text || '').trim();
    const detectedLanguage = this.detectLanguage(cleanText, languageHint);
    const bizSettings = settings?.businessAutoReply || {};
    const ownerName = bizSettings.ownerName || config.telegram.business?.ownerName || 'Shelema';

    // Handle empty / punctuation-only / non-text without calling an external LLM unnecessarily
    if (isNonText || !cleanText || /^[?.!,\s…]+$/.test(cleanText)) {
      const fallback = this.buildFallbackReply({
        text: cleanText,
        language: detectedLanguage,
        ownerName,
        isNonText,
      });
      return {
        replyText: fallback,
        language: detectedLanguage,
        provider: 'rule_fallback',
      };
    }

    const cacheKey = `${connectionId}:${chatId}`;
    const history = this.getHistory(cacheKey);
    const systemPrompt = this.buildSystemPrompt({
      ownerName,
      personality: bizSettings.personality,
      customInstructions: bizSettings.customInstructions,
      senderName,
    });

    const preferredProvider = settings?.aiProvider || config.ai.defaultProvider || 'gemini';
    let generated = null;

    if (preferredProvider === 'openai' && config.ai.openaiApiKey) {
      generated = await this.generateWithOpenAI({ systemPrompt, history, userText: cleanText });
      if (!generated) {
        generated = await this.generateWithGemini({ systemPrompt, history, userText: cleanText });
      }
    } else {
      generated = await this.generateWithGemini({ systemPrompt, history, userText: cleanText });
      if (!generated && config.ai.openaiApiKey) {
        generated = await this.generateWithOpenAI({ systemPrompt, history, userText: cleanText });
      }
    }

    const finalReply =
      generated?.text ||
      this.buildFallbackReply({
        text: cleanText,
        language: detectedLanguage,
        ownerName,
        isNonText: false,
      });

    // Keep Telegram sendMessage within 4096-character limit safely
    const safeReply =
      finalReply.length > 3800
        ? `${finalReply.slice(0, 3800).trim()}...`
        : finalReply;

    this.recordTurn(cacheKey, cleanText, safeReply);

    return {
      replyText: safeReply,
      language: detectedLanguage,
      provider: generated?.provider || 'rule_fallback',
    };
  }
}

module.exports = new BusinessReplyService();
