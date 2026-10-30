const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config/env');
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

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploaded documents
const uploadDir = path.resolve(__dirname, '../uploads/education');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads/education', express.static(uploadDir));

// API Routes
app.use('/api', apiRoutes);

// Fallback direct /health endpoint in addition to /api/health
app.use('/health', apiRoutes);

// Optional: Serve React Admin Dashboard if built (dist directory exists)
const dashboardDist = path.resolve(__dirname, '../../dashboard/dist');
if (fs.existsSync(dashboardDist)) {
  app.use(express.static(dashboardDist));
  app.get(/^(?!\/(api|health|uploads)).*/, (req, res) => {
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
