const express = require('express');
const router  = express.Router();

const {
  getStations,
  getRoutes,
  getSchedule,
  getAlerts
} = require('../controllers/public.controller');

// All routes here are public reference data endpoints

// GET /api/public/stations
router.get('/stations', getStations);

// GET /api/public/routes
router.get('/routes', getRoutes);

// GET /api/public/schedule?routeId=xyz
router.get('/schedule', getSchedule);

// GET /api/public/alerts
router.get('/alerts', getAlerts);

module.exports = router;
