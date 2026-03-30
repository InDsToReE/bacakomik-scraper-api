require('dotenv').config();

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const cached = res.locals?.cached ? '[CACHE]' : '';
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms ${cached}`);
  });
  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX || 100),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak request, coba lagi nanti',
  },
});
app.use('/api', limiter);

// ── Routes ────────────────────────────────────────────────────
app.use('/api', routes);

// Root redirect ke dokumentasi
app.get('/', (req, res) => res.redirect('/api'));

// ── Error Handlers ────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('╔══════════════════════════════════════════╗');
    console.log('║     BacaKomik Scraper API  v1.0.0        ║');
    console.log('╠══════════════════════════════════════════╣');
    console.log(`║  Server   : http://localhost:${PORT}          ║`);
    console.log(`║  Docs     : http://localhost:${PORT}/api      ║`);
    console.log(`║  Target   : ${process.env.BASE_URL}  ║`);
    console.log('╚══════════════════════════════════════════╝');
  });
}

module.exports = app;
