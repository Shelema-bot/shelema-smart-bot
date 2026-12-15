const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config/env');
const { getBot, syncWebhook } = require('./bot');
const apiRoutes = require('./routes');
const notFoundHandler = require('./middlewares/notFound.middleware');
const errorHandler = require('./middlewares/error.middleware');

const app = express();

// Enable CORS
app.use(
  cors({
    origin: config.clientUrl === '*' ? '*' : [config.clientUrl, 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
  })
);

// 1. Body parsing (MUST be defined before webhook and API routes)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Telegram Webhook Endpoints
// GET for browser diagnostics and live webhook status
app.get('/telegram-webhook', async (req, res) => {
  let webhookInfo = null;
  const bot = getBot();
  if (bot && bot.telegram) {
    try {
      webhookInfo = await bot.telegram.getWebhookInfo();
    } catch (e) {
      webhookInfo = { error: e.message };
    }
  }

  res.status(200).json({
    status: 'ok',
    mode: 'webhook',
    connectionMode: config.telegram.webhookUrl ? 'webhook' : 'polling',
    service: 'Shelema Smart Bot Telegram Webhook Endpoint',
    botInitialized: Boolean(bot),
    botUsername: bot?.botInfo?.username || 'ShelemaSmartBot',
    businessUpdatesSupported: true,
    webhookInfo,
    timestamp: new Date().toISOString(),
  });
});

// POST to re-sync or manually set the Telegram webhook
app.post('/api/bot/sync-webhook', async (req, res) => {
  try {
    const { webhookUrl } = req.body || {};
    const result = await syncWebhook(webhookUrl);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST to receive updates from Telegram servers
app.post('/telegram-webhook', async (req, res) => {
  // Optional Telegram webhook secret token validation when TELEGRAM_WEBHOOK_SECRET is configured
  if (config.telegram.webhookSecret) {
    const incomingSecret = req.get('X-Telegram-Bot-Api-Secret-Token') || '';
    if (incomingSecret !== config.telegram.webhookSecret) {
      console.warn('🛡️ [Telegram Webhook] Rejected request with invalid secret token.');
      return res.status(401).send('Unauthorized');
    }
  }

  const update = req.body;
  if (!update || typeof update !== 'object') {
    return res.status(200).send('OK (Empty payload)');
  }

  const updateId = update.update_id || 'unknown';
  const updateType = Object.keys(update).find((k) => k !== 'update_id') || 'unknown';

  // Privacy-safe update logging: never log private message bodies or credentials
  let detail = '';
  if (update.business_connection) {
    const connId = String(update.business_connection.id || '');
    const masked = connId.length > 8 ? `${connId.slice(0, 4)}...${connId.slice(-4)}` : connId;
    detail = `conn=${masked} enabled=${Boolean(update.business_connection.is_enabled)}`;
  } else if (update.business_message) {
    const connId = String(update.business_message.business_connection_id || '');
    const masked = connId.length > 8 ? `${connId.slice(0, 4)}...${connId.slice(-4)}` : connId;
    detail = `conn=${masked} chat=${update.business_message.chat?.id || 'unknown'} msg=${update.business_message.message_id || 'unknown'}`;
  } else if (update.edited_business_message) {
    detail = `chat=${update.edited_business_message.chat?.id || 'unknown'} msg=${update.edited_business_message.message_id || 'unknown'}`;
  } else if (update.message) {
    const fromId = update.message.from?.id || 'User';
    const isCommand = typeof update.message.text === 'string' && update.message.text.startsWith('/');
    detail = isCommand
      ? `from=${fromId} cmd=${update.message.text.split(/\s+/)[0]}`
      : `from=${fromId} chat=${update.message.chat?.id || 'unknown'}`;
  } else if (update.callback_query) {
    const fromId = update.callback_query.from?.id || 'User';
    detail = `callback from=${fromId} action=${update.callback_query.data || ''}`;
  }

  console.log(`📩 [Telegram Webhook] Update #${updateId} [${updateType}] ${detail}`);

  try {
    const bot = getBot();
    if (!bot) {
      console.warn(`⚠️ [Telegram Webhook] Bot instance not ready yet for update #${updateId}.`);
      return res.status(200).send('OK (Bot initializing)');
    }

    await bot.handleUpdate(update, res);

    if (!res.headersSent) {
      res.status(200).send('OK');
    }
  } catch (error) {
    console.error(`❌ [Telegram Webhook Error] Failed processing update #${updateId}:`, error.message || error);
    if (!res.headersSent) {
      res.status(200).send('OK'); // Always return 200 so Telegram doesn't retry indefinitely
    }
  }
});

// 3. Serve static uploaded documents
const uploadDir = path.resolve(__dirname, '../uploads/education');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads/education', express.static(uploadDir));

// 4. API Routes
app.use('/api', apiRoutes);

// Fallback direct /health endpoint in addition to /api/health
app.use('/health', apiRoutes);

// 5. Optional: Serve React Admin Dashboard if built (dist directory exists)
const dashboardDist = path.resolve(__dirname, '../../dashboard/dist');
if (fs.existsSync(dashboardDist)) {
  app.use(express.static(dashboardDist, { index: false }));

  app.get('/', (req, res) => {
    // If browser requests HTML, serve React Dashboard; otherwise return API status JSON
    if (req.headers.accept && req.headers.accept.includes('text/html')) {
      return res.sendFile(path.join(dashboardDist, 'index.html'));
    }
    res.json({
      name: 'Shelema Smart Bot API',
      status: 'active',
      healthCheck: '/api/health',
      docs: 'Phase 2: CS Education Center active',
    });
  });

  app.get(/^(?!\/(api|health|uploads|telegram-webhook)).*/, (req, res) => {
    res.sendFile(path.join(dashboardDist, 'index.html'));
  });
} else {
  // Root welcome route when running in API-only mode
  app.get('/', (req, res) => {
    res.json({
      name: 'Shelema Smart Bot API',
      status: 'active',
      healthCheck: '/api/health',
      docs: 'Phase 2: CS Education Center active',
    });
  });
}

// 404 handler
app.use(notFoundHandler);

// Central error handler
app.use(errorHandler);

module.exports = app;
