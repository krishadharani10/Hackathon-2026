const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');
const { verifyToken, requireRole } = require('../middleware/auth.middleware');
const socketService = require('../services/socketService');

// GET /api/alerts (Public/Passenger: see active alerts)
router.get('/', async (req, res, next) => {
  try {
    const alerts = await Alert.find().sort({ createdAt: -1 }).limit(20);
    res.json({ alerts });
  } catch (err) {
    next(err);
  }
});

// POST /api/alerts (Admin only: Broadcast new alert)
router.post('/', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const { type, message, busId, severity } = req.body;
    
    const alert = await Alert.create({
      type,
      message,
      busId,
      severity: severity || type === 'cancelled' ? 'critical' : 'warning',
      status: 'active'
    });

    // Broadcast live over WebSockets
    socketService.emitNewAlert(alert);

    res.status(201).json({ message: 'Alert broadcasted successfully', alert });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
