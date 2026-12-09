const mongoose = require('mongoose');
const config = require('../config/env');
const packageJson = require('../../package.json');

const getDbStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

const getHealth = (req, res) => {
  const tz = config.displayTimezone || 'America/New_York';
  const addisTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Addis_Ababa',
    dateStyle: 'full',
    timeStyle: 'long',
  }).format(new Date());

  const response = {
    status: 'ok',
    service: 'Shelema Smart Bot API',
    version: packageJson.version,
    environment: config.env,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    displayTimezone: tz,
    localTimeAddisAbaba: addisTime,
    database: {
      status: getDbStatus(),
      configured: Boolean(config.mongodb.uri),
    },
    modules: {
      authentication: 'ready',
      educationCenter: 'ready',
      directMessaging: 'ready',
      channelManagement: 'ready',
      dynamicFormBuilder: 'ready',
      aiAssistant: {
        defaultProvider: config.ai.defaultProvider,
        geminiConfigured: Boolean(config.ai.geminiApiKey),
        openAiConfigured: Boolean(config.ai.openaiApiKey),
      },
      socialMediaIntegration: 'ready',
    },
  };

  res.status(200).json(response);
};

module.exports = {
  getHealth,
};
