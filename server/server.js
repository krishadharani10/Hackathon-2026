const http = require('http');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

// Load env vars
dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');
const initSocket = require('./socket/index');
const socketService = require('./services/socketService');

// Connect to MongoDB
connectDB();

const server = http.createServer(app);

// Initialise Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Make io available to all controllers via socketService
socketService.init(io);

// Register socket event handlers
initSocket(io);

const { startSimulator } = require('./services/busSimulator');

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  // Start the background real-time bus simulator for Phase 9
  startSimulator();
});
