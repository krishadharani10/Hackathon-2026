const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth.middleware');

const {
  bookWithCard,
  bookWithQR,
  validateQR,
  getBookingHistory
} = require('../controllers/booking.controller');

// ─────────────────────────────────────────────────────────
// POST /api/booking/card
// Need to be authenticated (kiosk terminal or passenger)
// ─────────────────────────────────────────────────────────
router.post('/card', bookWithCard);

// ─────────────────────────────────────────────────────────
// POST /api/booking/qr
// Publicly accessible for users without an account/card
// ─────────────────────────────────────────────────────────
router.post('/qr', bookWithQR);

// ─────────────────────────────────────────────────────────
// POST /api/booking/validate-qr
// Called by gate hardware/kiosk API when a physical QR is scanned
// ─────────────────────────────────────────────────────────
router.post('/validate-qr', validateQR);

// ─────────────────────────────────────────────────────────
// GET /api/booking/history
// Protected - gets passenger's own bookings
// ─────────────────────────────────────────────────────────
router.get('/history', verifyToken, getBookingHistory);

module.exports = router;
