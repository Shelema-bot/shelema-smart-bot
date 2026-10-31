const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env or root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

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
    defaultLanguage: process.env.DEFAULT_BOT_LANGUAGE || 'en',
    supportedLanguages: ['om', 'am', 'en'], // 1. Afaan Oromo, 2. Amharic, 3. English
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
    geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  football: {
    provider: process.env.FOOTBALL_API_PROVIDER || 'api-football',
    apiKey: process.env.FOOTBALL_API_KEY || '',
    baseUrl: process.env.FOOTBALL_API_BASE_URL || 'https://v3.football.api-sports.io',
    timezone: process.env.FOOTBALL_TIMEZONE || 'America/New_York',
    season: parseInt(process.env.FOOTBALL_SEASON, 10) || 2026,
    cacheTtlSeconds: parseInt(process.env.FOOTBALL_CACHE_TTL_SECONDS, 10) || 300,
    liveCacheTtlSeconds: parseInt(process.env.FOOTBALL_LIVE_CACHE_TTL_SECONDS, 10) || 60,
    standingsCacheTtlSeconds: parseInt(process.env.FOOTBALL_STANDINGS_CACHE_TTL_SECONDS, 10) || 14400,
    pollerEnabled: process.env.FOOTBALL_POLLER_ENABLED !== 'false',
    pollCron: process.env.FOOTBALL_POLL_CRON || '*/2 * * * *',
    pollIntervalMinutes: parseInt(process.env.FOOTBALL_POLL_INTERVAL_MINUTES, 10) || 2,
  },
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
