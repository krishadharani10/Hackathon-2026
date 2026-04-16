const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ── Join a station room (passenger app listens for arrivals) ──
    // Client emits: { stationId }
    socket.on('join:station', ({ stationId }) => {
      if (stationId) {
        socket.join(`station:${stationId}`);
        console.log(`   Socket ${socket.id} joined room station:${stationId}`);
      }
    });

    // ── Join a route room ─────────────────────────────────────────
    socket.on('join:route', ({ routeId }) => {
      if (routeId) {
        socket.join(`route:${routeId}`);
        console.log(`   Socket ${socket.id} joined room route:${routeId}`);
      }
    });

    // ── Bus location update (from driver app / simulator) ─────────
    // Client emits: { busId, lat, lng, speed, routeCoordIndex }
    // Server broadcasts to ALL (admin map, passenger tracking page)
    socket.on('bus:location-update', (data) => {
      io.emit('busLocation', data);
    });

    // ── Bus status change (admin sets delayed / cancelled) ────────
    // Client emits: { busId, status, message }
    socket.on('bus:status-change', (data) => {
      io.emit('busStatusChange', data);
    });

    // ── rfid:tap is emitted SERVER → CLIENT only (via socketService)
    // ESP8266 POSTs to REST API → auth.controller calls socketService.emitRfidTap()
    // This socket event is NOT sent from a browser client
    // Documented here for reference only

    // ─────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = initSocket;
