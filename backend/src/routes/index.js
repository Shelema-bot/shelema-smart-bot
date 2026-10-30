const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const educationRoutes = require('./education');
const messagingRoutes = require('./messaging.routes');

const router = express.Router();

// Mount health routes at /api/health
router.use('/health', healthRoutes);

// Mount auth routes at /api/auth
router.use('/auth', authRoutes);

// Mount Computer Science Education Center at /api/education
router.use('/education', educationRoutes);

// Mount Direct Messaging at /api/messages
router.use('/messages', messagingRoutes);

module.exports = router;
