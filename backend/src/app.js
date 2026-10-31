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
  const update = req.body;
  if (!update || typeof update !== 'object') {
    return res.status(200).send('OK (Empty payload)');
  }

  const updateId = update.update_id || 'unknown';
  const updateType = Object.keys(update).find((k) => k !== 'update_id') || 'unknown';

  let detail = '';
  if (update.message) {
    const from = update.message.from?.username
      ? `@${update.message.from.username}`
      : (update.message.from?.first_name || update.message.from?.id || 'User');
    detail = `from ${from}: "${update.message.text || '[Media/Action]'}"`;
  } else if (update.callback_query) {
    const from = update.callback_query.from?.username
      ? `@${update.callback_query.from.username}`
      : (update.callback_query.from?.first_name || update.callback_query.from?.id || 'User');
    detail = `callback from ${from}: "${update.callback_query.data}"`;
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
