const Station = require('../models/Station');
const Route   = require('../models/Route');
const Alert   = require('../models/Alert');

// ─────────────────────────────────────────────────────────
// GET /api/public/stations
// Returns all active stations (for dropdowns / map plotting)
// ─────────────────────────────────────────────────────────
const getStations = async (req, res) => {
  try {
    const stations = await Station.find({ isActive: true }).sort({ name: 1 });
    res.status(200).json({ stations });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch stations' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/public/routes
// Returns all routes, populates station info in exactly the order they appear
// ─────────────────────────────────────────────────────────
const getRoutes = async (req, res) => {
  try {
    const routes = await Route.find({ isActive: true })
      .populate('stops.stationId', 'name code lat lng isActive')
      .sort({ name: 1 });
    res.status(200).json({ routes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch routes' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/public/schedule?routeId=xyz
// Returns the static schedule info for a specific route
// ─────────────────────────────────────────────────────────
const getSchedule = async (req, res) => {
  try {
    const { routeId } = req.query;

    if (!routeId) {
      return res.status(400).json({ message: 'routeId is required' });
    }

    const route = await Route.findById(routeId).select('name schedule isActive');
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    res.status(200).json({ route });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch schedule' });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/public/alerts
// Returns all CURRENT (unresolved) network alerts sorted newest first
// ─────────────────────────────────────────────────────────
const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ resolved: false })
      .populate('busId', 'busNumber routeId')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ alerts });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch alerts' });
  }
};

module.exports = {
  getStations,
  getRoutes,
  getSchedule,
  getAlerts
};
