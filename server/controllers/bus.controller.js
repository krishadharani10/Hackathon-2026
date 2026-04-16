const Route = require('../models/Route');
const Bus   = require('../models/Bus');
const { calculateFare } = require('../services/fareEngine');

// ─────────────────────────────────────────────────────────
// GET /api/buses/search
// Query params: fromStationId, toStationId, seats, date (optional)
// ─────────────────────────────────────────────────────────
const searchBuses = async (req, res) => {
  try {
    const { fromStationId, toStationId, seats } = req.query;
    const requestedSeats = parseInt(seats) || 1;

    if (!fromStationId || !toStationId) {
      return res.status(400).json({ message: 'fromStationId and toStationId are required' });
    }

    if (fromStationId === toStationId) {
      return res.status(400).json({ message: 'Source and destination cannot be the same' });
    }

    // 1. Find all routes that contain BOTH stations in the CORRECT order
    const allRoutes = await Route.find({ isActive: true });
    const validRoutes = allRoutes.filter(route => {
      const fromIndex = route.stops.findIndex(s => s.stationId.toString() === fromStationId);
      const toIndex   = route.stops.findIndex(s => s.stationId.toString() === toStationId);
      return fromIndex !== -1 && toIndex !== -1 && fromIndex < toIndex;
    });

    if (validRoutes.length === 0) {
      return res.status(200).json({ buses: [], message: 'No direct route found between these stations' });
    }

    const routeIds = validRoutes.map(r => r._id);

    // 2. Find active buses on these routes with enough available seats
    // We want buses that are running ('on-time' or 'delayed')
    const buses = await Bus.find({
      routeId: { $in: routeIds },
      status: { $in: ['on-time', 'delayed'] }
    }).populate('routeId');

    // 3. Filter and map buses using the fare engine and seat availability
    const availableBuses = [];

    for (const bus of buses) {
      // Check seat availability (virtual field `availableSeats` can't be used directly in simple find queries reliably without match, so check here)
      const available = bus.totalSeats - bus.bookedSeats;
      if (available < requestedSeats) continue;

      // Calculate fare and ETA for this bus's route segment
      const fareInfo = await calculateFare(bus.routeId._id, fromStationId, toStationId, requestedSeats);
      if (!fareInfo) continue;

      // Ensure bus hasn't already passed the 'fromStationId'
      // Find the index of the boarding station
      const boardingIndex = bus.routeId.stops.findIndex(s => s.stationId.toString() === fromStationId);
      
      // The bus is currently at or between stops based on its routeCoordIndex.
      // For simplicity in search, if the bus's ETA is valid (which we'd roughly guess based on current location), we show it.
      // In a real system, we'd check if bus.nextStationETA > now OR bus.routeCoordIndex < boarding station index.
      // Here, let's just make sure the bus hasn't passed the boardingIndex (if we had station indices tracked on the bus).
      // For this phase, we'll return all active buses on the route and let the UI sort by upcoming ETAs.

      // In a hackathon context, we'll assign a mock "ETA to arrival" between 2 and 15 mins for demo.
      const etaMinutes = Math.floor(Math.random() * 14) + 2; 
      // Next ETA timestamp
      const arrivalTime = new Date(Date.now() + etaMinutes * 60000);

      availableBuses.push({
        busId: bus._id,
        busNumber: bus.busNumber,
        routeId: bus.routeId._id,
        routeName: bus.routeId.name,
        availableSeats: available,
        fare: fareInfo.fare,
        distanceKm: fareInfo.distanceKm,
        travelTimeMinutes: fareInfo.estimatedMinutes,
        etaMinutes: etaMinutes,
        arrivalTime: arrivalTime,
        status: bus.status
      });
    }

    // Sort by ETA ascending
    availableBuses.sort((a, b) => a.etaMinutes - b.etaMinutes);

    return res.status(200).json({ buses: availableBuses });
  } catch (error) {
    console.error('Search Buses Error:', error);
    res.status(500).json({ message: 'Failed to search buses' });
  }
};

module.exports = { searchBuses };
