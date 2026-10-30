const mongoose = require('mongoose');
const config = require('./env');

/**
 * Connect to MongoDB Atlas
 */
const connectDB = async () => {
  const uri = config.mongodb.uri;

  if (!uri) {
    console.warn('⚠️  [MongoDB] MONGODB_URI is not set in environment variables.');
    console.warn('ℹ️  Please set MONGODB_URI in backend/.env to connect to MongoDB Atlas.');
    return null;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log(`✅ [MongoDB] Connected successfully to host: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ [MongoDB] Connection error: ${error.message}`);
    // Do not crash immediately in development if DB is not reachable; allow API server to run
    if (config.env === 'production') {
      process.exit(1);
    }
    return null;
  }
};

// Monitor connection events
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  [MongoDB] Connection disconnected.');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 [MongoDB] Connection re-established.');
});

mongoose.connection.on('error', (err) => {
  console.error(`❌ [MongoDB] Runtime error: ${err.message}`);
});

module.exports = { connectDB };
