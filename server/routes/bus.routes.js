const express = require('express');
const router  = express.Router();
const { searchBuses } = require('../controllers/bus.controller');

// ─────────────────────────────────────────────────────────
// GET /api/buses/search
// Publicly accessible to search for available buses
// Query: ?fromStationId=xx&toStationId=xx&seats=2
// ─────────────────────────────────────────────────────────
router.get('/search', searchBuses);

module.exports = router;
