const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const socketService = require('../services/socketService');

// ─────────────────────────────────────────────────────────
// POST /api/auth/register
// Body: { name, mobile }
// Creates a new passenger account and returns JWT
// ─────────────────────────────────────────────────────────
const register = async (req, res) => {
  const { name, mobile } = req.body;

  if (!name || !mobile) {
    return res.status(400).json({ message: 'Name and mobile are required' });
  }

  const existing = await User.findOne({ mobile });
  if (existing) {
    return res.status(409).json({ message: 'Mobile number already registered. Please log in.' });
  }

  const user = await User.create({ name: name.trim(), mobile, role: 'passenger' });
  const token = generateToken(user._id, user.role);

  return res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/login
// Body: { mobile }
// Stub OTP — accepts any registered mobile, returns JWT
// Real OTP (Twilio/Firebase) can be added later
// ─────────────────────────────────────────────────────────
const login = async (req, res) => {
  const { mobile } = req.body;

  if (!mobile) {
    return res.status(400).json({ message: 'Mobile number is required' });
  }

  const user = await User.findOne({ mobile });
  if (!user) {
    return res.status(404).json({
      message: 'No account found with this mobile number. Please register first.',
    });
  }

  const token = generateToken(user._id, user.role);

  return res.status(200).json({
    token,
    user: sanitizeUser(user),
  });
};

// ─────────────────────────────────────────────────────────
// POST /api/auth/verify-card
// Body: { cardUID }
// Used by:
//   1. Kiosk hidden input (keyboard-emulating USB reader)
//   2. ESP8266 + RC522 over WiFi HTTP POST
// On success: emits rfid:tap Socket.io event → kiosk UI auto-advances
// ─────────────────────────────────────────────────────────
const verifyCard = async (req, res) => {
  const { cardUID } = req.body;

  if (!cardUID) {
    return res.status(400).json({ message: 'cardUID is required' });
  }

  const normalizedUID = cardUID.toUpperCase().trim();
  const user = await User.findOne({ cardUID: normalizedUID });

  if (!user) {
    // Emit a failed tap so kiosk UI can show error state
    socketService.emit('rfid:tap-failed', { cardUID: normalizedUID });
    return res.status(404).json({
      message: 'Card not registered. Please use mobile number or visit the counter.',
    });
  }

  const userData = sanitizeUser(user);

  // ── Emit Socket.io event ──────────────────────────────
  // The kiosk React app listens for this event and automatically
  // advances from Step 1 (tap card) to Step 2 (user confirmation)
  // ESP8266 POSTs here → server emits → kiosk reacts
  socketService.emitRfidTap(userData);

  return res.status(200).json({ user: userData });
};

// ─────────────────────────────────────────────────────────
// Helper: strip internal fields before sending to client
// ─────────────────────────────────────────────────────────
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  mobile: user.mobile,
  walletBalance: user.walletBalance,
  cardUID: user.cardUID || null,
  role: user.role,
  createdAt: user.createdAt,
});

module.exports = { register, login, verifyCard };
