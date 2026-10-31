const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { initBot, stopBot } = require('./bot');
const { seedEducationData } = require('./seeds/educationSeeds');
const footballAlertService = require('./services/footballAlert.service');

const PORT = config.port;

let server;

const startServer = async () => {
  // Connect to MongoDB Atlas
  await connectDB();

  server = app.listen(PORT, () => {
    console.log('====================================================');
    console.log(`🤖 Shelema Smart Bot Server`);
    console.log(`🚀 Server running in [${config.env}] mode on port ${PORT}`);
    console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🌍 Default Timezone: ${config.football.timezone}`);
    console.log('====================================================');
  });

  // Initialize Telegram Bot service
  await initBot();

  // Start background football live match & goal alert poller (2026/27 season)
  if (config.football?.pollerEnabled !== false) {
    footballAlertService.startPoller();
  }

  // Initialize verified universities and CS curricula seed data (non-blocking)
  seedEducationData().catch((seedErr) => {
    console.error('❌ [Education Seeds Error]:', seedErr.message);
  });

  return server;
};

// Graceful shutdown handling
const gracefulShutdown = (signal) => {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  stopBot();
  footballAlertService.stopPoller();
  if (server) {
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();

module.exports = { app, startServer };
