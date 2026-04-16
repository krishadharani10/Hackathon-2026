const Route = require('../models/Route');
const { MIN_FARE_RUPEES, FARE_PER_KM } = require('../config/constants');

/**
 * Calculates fare and estimated travel time between two stations on a specific route.
 * @param {string} routeId - Mongoose ObjectId of the route
 * @param {string} fromStationId - Mongoose ObjectId
 * @param {string} toStationId - Mongoose ObjectId
 * @param {number} seats - Number of seats booked
 * @returns {Promise<{fare: number, distanceKm: number, estimatedMinutes: number}|null>}
 */
const calculateFare = async (routeId, fromStationId, toStationId, seats = 1) => {
  const route = await Route.findById(routeId);
  if (!route) return null;

  const fromIndex = route.stops.findIndex((s) => s.stationId.toString() === fromStationId.toString());
  const toIndex   = route.stops.findIndex((s) => s.stationId.toString() === toStationId.toString());

  // Stations not on route, or order is wrong (from must be before to)
  if (fromIndex === -1 || toIndex === -1 || fromIndex >= toIndex) {
    return null;
  }

  // Sum distance from `fromIndex + 1` up to `toIndex`
  let totalDistanceKm = 0;
  for (let i = fromIndex + 1; i <= toIndex; i++) {
    totalDistanceKm += route.stops[i].distanceFromPrevKm;
  }

  // Base fare + (Rate * Distance)
  const baseFarePerSeat = MIN_FARE_RUPEES + (FARE_PER_KM * totalDistanceKm);
  const totalFare = Math.round(baseFarePerSeat * seats);

  // Assuming average BRTS speed of 25 km/h in city traffic
  // Time = (Distance / Speed) * 60 minutes
  const estimatedMinutes = Math.round((totalDistanceKm / 25) * 60) || 2; // min 2 mins

  return {
    fare: totalFare,
    distanceKm: Number(totalDistanceKm.toFixed(2)),
    estimatedMinutes,
  };
};

module.exports = { calculateFare };
