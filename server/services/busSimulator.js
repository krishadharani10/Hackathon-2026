const cron = require('node-cron');
const Bus = require('../models/Bus');
const socketService = require('./socketService');

// Hardcoded route coordinates for the hackathon map (Ahmedabad area)
const routeCoordinates = {
  // A rough path traversing Ahmedabad east-west
  'Route A': [
    { lat: 23.0338, lng: 72.5850 }, // Kalupur (Start)
    { lat: 23.0225, lng: 72.5714 }, // Astodia
    { lat: 23.0130, lng: 72.5620 }, // Geeta Mandir
    { lat: 23.0200, lng: 72.5350 }, // Paldi
    { lat: 23.0250, lng: 72.5050 }  // Shivranjani (End)
  ],
  // North-South
  'Route B': [
    { lat: 23.0600, lng: 72.5800 }, // RTO (Start)
    { lat: 23.0450, lng: 72.5700 }, // Vadaj
    { lat: 23.0200, lng: 72.5350 }, // Paldi
    { lat: 23.0100, lng: 72.5200 }, // Vasna (End)
  ],
  // SG Highway
  'Route C': [
    { lat: 23.0800, lng: 72.5250 }, // Zydus
    { lat: 23.0450, lng: 72.5150 }, // Iscon
    { lat: 23.0250, lng: 72.5050 }, // Shivranjani
    { lat: 23.0100, lng: 72.5000 }  // Prahlad Nagar
  ]
};

// Interpolate between discrete stops to make it look smooth
const generateSmoothPath = (stops, segments = 5) => {
  const path = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const start = stops[i];
    const end = stops[i + 1];
    const dLat = (end.lat - start.lat) / segments;
    const dLng = (end.lng - start.lng) / segments;
    
    for (let j = 0; j < segments; j++) {
      path.push({ lat: start.lat + dLat * j, lng: start.lng + dLng * j });
    }
  }
  path.push(stops[stops.length - 1]);
  return path;
};

// Map Route Names to smooth paths
const paths = {
  'Route A': generateSmoothPath(routeCoordinates['Route A']),
  'Route B': generateSmoothPath(routeCoordinates['Route B']),
  'Route C': generateSmoothPath(routeCoordinates['Route C'])
};

// In-memory state for where buses currently are
const busPositions = {};

const startSimulator = async () => {
  console.log('🚌 Starting Live Bus Simulator...');
  
  // Every 5 seconds, move the buses
  cron.schedule('*/5 * * * * *', async () => {
    try {
      // 1. Fetch active buses with their populated routes
      const activeBuses = await Bus.find({ status: 'active' }).populate('routeId');
      
      activeBuses.forEach(bus => {
        if (!bus.routeId) return;
        const routeName = bus.routeId.name;
        const path = paths[routeName];
        if (!path) return;

        // Initialize state for bus if missing
        if (!busPositions[bus._id]) {
          // Stagger starting positions based on bus total capacity modulus so they don't overlap
          const startIndex = bus.totalSeats % path.length; 
          busPositions[bus._id] = { index: startIndex, direction: 1 };
        }

        let state = busPositions[bus._id];

        // Move to next point
        state.index += state.direction;

        // Bounce back behavior at ends of the route
        if (state.index >= path.length) {
          state.index = path.length - 2;
          state.direction = -1;
        } else if (state.index < 0) {
          state.index = 1;
          state.direction = 1;
        }

        const currentLocation = path[state.index];

        // Ensure socketService has a method to emit
        if (socketService.io) {
          socketService.io.emit('bus:location', {
            busId: bus._id,
            busNumber: bus.busNumber,
            routeName: routeName,
            lat: currentLocation.lat,
            lng: currentLocation.lng,
            availableSeats: bus.totalSeats - bus.bookedSeats,
            nextStationETA: new Date(Date.now() + 10 * 60000) // Fake 10 min ETA
          });
        }
      });
      
    } catch (err) {
      console.error('Bus Simulator Tick Error:', err);
    }
  });
};

module.exports = { startSimulator };
