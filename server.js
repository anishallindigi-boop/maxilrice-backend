'use strict';

const path = require('path');
const express = require('express');

require('./src/db'); // loads .env files and configures mongoose

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

/* ---------- CORS (only needed when calling Express directly) ---------- */
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (allowedOrigins.includes('*') || allowedOrigins.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});

app.use(express.json({ limit: '25mb' }));

/* ---------- Media files are shared with the Next.js public folder ---------- */
app.use('/uploads', express.static(path.resolve(__dirname, '../my-app/public/uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ success: true, service: 'skrm-express-backend', uptime: process.uptime() });
});

app.use('/api', require('./src/routes'));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// eslint-disable-next-line no-unused-vars
app.use((error, _req, res, _next) => {
  console.error('Unhandled backend error:', error);
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File is too large (max 20 MB)' });
  }
  return res.status(500).json({ error: error.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`SKRM Express backend running at http://localhost:${PORT}`);
});
