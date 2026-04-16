const express = require('express');
const router  = express.Router();

const { register, login, verifyCard } = require('../controllers/auth.controller');

// ─────────────────────────────────────────────────────────
// POST /api/auth/register
// Public — create new passenger account
// Body: { name, mobile }
// ─────────────────────────────────────────────────────────
router.post('/register', register);

// ─────────────────────────────────────────────────────────
// POST /api/auth/login
// Public — login with mobile (stub OTP)
// Body: { mobile }
// ─────────────────────────────────────────────────────────
router.post('/login', login);

// ─────────────────────────────────────────────────────────
// POST /api/auth/verify-card
// Public — called by:
//   • ESP8266 over WiFi when card is tapped (hardware)
//   • Kiosk hidden input field (USB HID reader fallback)
// Body: { cardUID }
// Emits rfid:tap Socket.io event → kiosk UI auto-advances
// ─────────────────────────────────────────────────────────
router.post('/verify-card', verifyCard);

module.exports = router;
