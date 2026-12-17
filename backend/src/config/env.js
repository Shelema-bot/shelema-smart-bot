const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env or root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const parseAllowedOwnerIds = () => {
  const raw = process.env.TELEGRAM_BUSINESS_OWNER_IDS || process.env.ADMIN_TELEGRAM_ID || '';
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id && id !== 'your_telegram_user_id');
};

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodb: {
    uri: process.env.MONGODB_URI || process.env.MONGO_URI || '',
  },
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    webhookUrl: process.env.TELEGRAM_WEBHOOK_URL || '',
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || '',
    defaultLanguage: process.env.DEFAULT_BOT_LANGUAGE || 'en',
    supportedLanguages: ['om', 'am', 'en'], // 1. Afaan Oromo, 2. Amharic, 3. English
    business: {
      enabled: process.env.TELEGRAM_BUSINESS_AUTO_REPLY_ENABLED !== 'false',
      allowedOwnerIds: parseAllowedOwnerIds(),
      ownerName: process.env.TELEGRAM_BUSINESS_OWNER_NAME || 'Shelema',
      personality:
        process.env.TELEGRAM_BUSINESS_PERSONALITY ||
        'Warm, polite, concise, natural, and helpful personal assistant.',
      customInstructions: process.env.TELEGRAM_BUSINESS_INSTRUCTIONS || '',
      replyDelaySeconds: (() => {
        const parsed = Number(process.env.TELEGRAM_BUSINESS_REPLY_DELAY_SECONDS);
        return !Number.isNaN(parsed) && parsed >= 0 ? parsed : 60;
      })(),
    },
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'shelema_smart_bot_dev_secret_key_change_me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    adminTelegramId: process.env.ADMIN_TELEGRAM_ID || '',
    adminEmail: (process.env.ADMIN_EMAIL || 'shelemaagari@gmail.com').toLowerCase().trim(),
    adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
  },
  ai: {
    defaultProvider: process.env.DEFAULT_AI_PROVIDER || 'gemini',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  displayTimezone: process.env.DISPLAY_TIMEZONE || 'America/New_York',
  social: {
    portfolioUrl: process.env.PORTFOLIO_URL || 'https://shelema-bot.github.io/portfolio/',
    githubUrl: process.env.GITHUB_URL || 'https://github.com/Shelema-bot',
    telegramChannelUrl: process.env.TELEGRAM_CHANNEL_URL || 'https://t.me/ijoolleeortodoksii',
    tiktokUrl: process.env.TIKTOK_URL || '',
    facebookUrl: process.env.FACEBOOK_URL || '',
    linkedinUrl: process.env.LINKEDIN_URL || '',
    youtubeUrl: process.env.YOUTUBE_URL || '',
  },
};

module.exports = config;
