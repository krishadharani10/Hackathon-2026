const express    = require('express');
const cors       = require('cors');
const { errorHandler } = require('./middleware/errorHandler');

// Route imports
const authRoutes    = require('./routes/auth.routes');
const userRoutes    = require('./routes/user.routes');
const busRoutes     = require('./routes/bus.routes');
const bookingRoutes = require('./routes/booking.routes');
const walletRoutes  = require('./routes/wallet.routes');
const publicRoutes  = require('./routes/public.routes');
const alertsRoutes  = require('./routes/alerts.routes');

const app = express();

// ── Middleware ────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Health check ──────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    message: 'BRTS Smart System API is running',
    version: '1.0.0',
    phase:   'Phase 5 — Wallet & stations APIs',
  });
});

// ── Routes ────────────────────────────────────────────────
app.use('/api',          publicRoutes); // Handles /api/stations, /api/routes, etc.
app.use('/api/auth',     authRoutes);
app.use('/api/users',    userRoutes);
app.use('/api/wallet',   walletRoutes);
app.use('/api/buses',    busRoutes);
app.use('/api/booking',  bookingRoutes);
app.use('/api/alerts',   alertsRoutes);

// ── 404 handler ───────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// ── Global error handler ──────────────────────────────────
app.use(errorHandler);

module.exports = app;
