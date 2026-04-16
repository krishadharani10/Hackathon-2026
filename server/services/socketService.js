/**
 * socketService.js
 * Singleton that holds the Socket.io `io` instance.
 * Allows any controller or service to emit events without
 * passing `io` through every function signature.
 *
 * Usage:
 *   // In server.js after creating io:
 *   socketService.init(io);
 *
 *   // In any controller:
 *   const socketService = require('../services/socketService');
 *   socketService.emit('rfid:tap', data);
 */

let _io = null;

/**
 * Initialise with the Socket.io server instance.
 * Call this once in server.js immediately after creating io.
 */
const init = (io) => {
  _io = io;
};

/**
 * Get the raw io instance (throws if not initialised).
 */
const getIO = () => {
  if (!_io) throw new Error('Socket.io has not been initialised — call socketService.init(io) first');
  return _io;
};

/**
 * Emit an event to ALL connected clients.
 * Safe to call — silently skips if io not ready.
 */
const emit = (event, data) => {
  if (_io) _io.emit(event, data);
};

/**
 * Emit an event to a specific room.
 */
const emitToRoom = (room, event, data) => {
  if (_io) _io.to(room).emit(event, data);
};

// ── Named event helpers ──────────────────────────────────

/** Fired when ESP8266 or kiosk input reads an RFID card */
const emitRfidTap = (userData) => emit('rfid:tap', userData);

/** Fired when a bus location changes (simulator / driver update) */
const emitBusLocation = (busData) => emit('busLocation', busData);

/** Fired when a new alert is created in the admin panel */
const emitNewAlert = (alertData) => emit('newAlert', alertData);

/** Fired when a ticket is successfully scanned at a gate */
const emitTicketScanned = (bookingData) => emit('ticket:scanned', bookingData);

/** Fired to a specific station room when ETA recalculates */
const emitStationArrivalUpdate = (stationId, arrivalData) =>
  emitToRoom(`station:${stationId}`, 'station:arrival-update', arrivalData);

module.exports = {
  init,
  getIO,
  emit,
  emitToRoom,
  emitRfidTap,
  emitBusLocation,
  emitNewAlert,
  emitTicketScanned,
  emitStationArrivalUpdate,
};
