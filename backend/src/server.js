const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { initBot, stopBot } = require('./bot');
const { seedEducationData } = require('./seeds/educationSeeds');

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
    console.log(`🌍 Default Timezone: ${config.displayTimezone}`);
    console.log('====================================================');
  });

  // Initialize Telegram Bot service
  await initBot();

  // Initialize verified universities and education curricula seed data (non-blocking)
  seedEducationData().catch((seedErr) => {
    console.error('❌ [Education Seeds Error]:', seedErr.message);
  });

  return server;
};

// Graceful shutdown handling
const gracefulShutdown = (signal) => {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  stopBot();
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
