const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { me } = require('./controllers/authController');
const { authenticate } = require('./middleware/auth');

const app = express();
app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/', (req, res) => res.json({ name: 'Support Ticket API', status: 'ok', version: 'v1' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/status', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  const uptimeSeconds = Math.floor(process.uptime());

  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'operational' : 'degraded',
    service: 'Support Ticket API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptimeSeconds,
    database: { status: databaseConnected ? 'connected' : 'disconnected' },
    runtime: { nodeVersion: process.version }
  });
});
app.use('/api/v1/auth', authRoutes);
app.get('/api/v1/me', authenticate, me);
app.use('/api/v1/tickets', ticketRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
