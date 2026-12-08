const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const educationRoutes = require('./education');
const messagingRoutes = require('./messaging.routes');
const formRoutes = require('./form.routes');
const adminRoutes = require('./admin.routes');
const resultRoutes = require('./result.routes');
const footballRoutes = require('./football.routes');
const channelRoutes = require('./channel.routes');

const router = express.Router();

// Mount health routes at /api/health
router.use('/health', healthRoutes);

// Mount auth routes at /api/auth
router.use('/auth', authRoutes);

// Mount Computer Science Education Center at /api/education
router.use('/education', educationRoutes);

// Mount Direct Messaging at /api/messages
router.use('/messages', messagingRoutes);

// Mount Dynamic Forms at /api/forms
router.use('/forms', formRoutes);

// Mount Admin Management at /api/admin
router.use('/admin', adminRoutes);

// Mount Student Academic Results at /api/results
router.use('/results', resultRoutes);

// Mount Football Center at /api/football
router.use('/football', footballRoutes);

// Mount Channel Management & Broadcasting at /api/channels
router.use('/channels', channelRoutes);

module.exports = router;
