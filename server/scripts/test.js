/**
 * test.js — Automated test suite for Phase 1 & Phase 2
 *
 * Tests:
 *  Phase 1: Server files load, DB connects, Express app initialises, Socket.io initialises
 *  Phase 2: All 8 models load, validation rules fire, seeded data is queryable and correct
 *
 * Run with:  node scripts/test.js
 */

const mongoose = require('mongoose');
const path     = require('path');
const dotenv   = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// ───────────────────────────────────────────
// Tiny test harness
// ───────────────────────────────────────────
let passed = 0;
let failed = 0;
const errors = [];

async function it(label, fn) {
  try {
    await fn();
    console.log(`  ✅  ${label}`);
    passed++;
  } catch (err) {
    console.log(`  ❌  ${label}`);
    console.log(`      → ${err.message}`);
    errors.push({ label, message: err.message });
    failed++;
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Assertion failed');
}

function assertThrows(fn, msg) {
  // Used to confirm a synchronous throw
  try { fn(); throw new Error('Expected throw but did not'); }
  catch (e) { if (e.message === 'Expected throw but did not') throw new Error(msg); }
}

// ───────────────────────────────────────────
// Models
// ───────────────────────────────────────────
const User        = require('../models/User');
const Station     = require('../models/Station');
const Route       = require('../models/Route');
const Bus         = require('../models/Bus');
const Booking     = require('../models/Booking');
const Transaction = require('../models/Transaction');
const GateLog     = require('../models/GateLog');
const Alert       = require('../models/Alert');

// ───────────────────────────────────────────
// MAIN
// ───────────────────────────────────────────
async function run() {
  console.log('\n════════════════════════════════════════════');
  console.log('  BRTS Smart System — Phase 1 & 2 Test Suite');
  console.log('════════════════════════════════════════════\n');

  // ════════════════════════════════════════
  // PHASE 1 — Infrastructure
  // ════════════════════════════════════════
  console.log('── PHASE 1: Infrastructure ─────────────────\n');

  await it('Environment: MONGO_URI is set', () => {
    assert(process.env.MONGO_URI, 'MONGO_URI is missing from .env');
  });

  await it('Environment: PORT is set', () => {
    assert(process.env.PORT, 'PORT is missing from .env');
  });

  await it('Environment: JWT_SECRET is set', () => {
    assert(process.env.JWT_SECRET, 'JWT_SECRET is missing from .env');
  });

  await it('app.js: Express app loads without errors', () => {
    const app = require('../app');
    assert(typeof app === 'function', 'app.js did not export an Express app function');
  });

  await it('app.js: Express app has a GET /api route', async () => {
    const app = require('../app');
    // Simulate a request to /api using supertest-lite approach
    const http = require('http');
    const server = http.createServer(app);
    await new Promise((resolve, reject) => {
      server.listen(0, () => {
        const port = server.address().port;
        http.get(`http://localhost:${port}/api`, (res) => {
          server.close();
          assert(res.statusCode === 200, `Expected 200, got ${res.statusCode}`);
          resolve();
        }).on('error', (e) => { server.close(); reject(e); });
      });
    });
  });

  await it('config/db.js: connectDB function exports correctly', () => {
    const connectDB = require('../config/db');
    assert(typeof connectDB === 'function', 'db.js must export a function');
  });

  await it('socket/index.js: initSocket function exports correctly', () => {
    const initSocket = require('../socket/index');
    assert(typeof initSocket === 'function', 'socket/index.js must export a function');
  });

  await it('middleware/errorHandler.js: errorHandler function exports correctly', () => {
    const { errorHandler } = require('../middleware/errorHandler');
    assert(typeof errorHandler === 'function', 'errorHandler must be a function');
  });

  // ── DB CONNECTION ──
  await it('MongoDB: connects successfully', async () => {
    await mongoose.connect(process.env.MONGO_URI);
    assert(mongoose.connection.readyState === 1, 'Mongoose readyState should be 1 (connected)');
  });

  // ════════════════════════════════════════
  // PHASE 2 — Models: Load
  // ════════════════════════════════════════
  console.log('\n── PHASE 2A: Model Loading ──────────────────\n');

  await it('User model: loads and is a Mongoose model', () => {
    assert(User.modelName === 'User', 'Expected model name "User"');
  });

  await it('Station model: loads and is a Mongoose model', () => {
    assert(Station.modelName === 'Station', 'Expected model name "Station"');
  });

  await it('Route model: loads and is a Mongoose model', () => {
    assert(Route.modelName === 'Route', 'Expected model name "Route"');
  });

  await it('Bus model: loads and is a Mongoose model', () => {
    assert(Bus.modelName === 'Bus', 'Expected model name "Bus"');
  });

  await it('Booking model: loads and is a Mongoose model', () => {
    assert(Booking.modelName === 'Booking', 'Expected model name "Booking"');
  });

  await it('Transaction model: loads and is a Mongoose model', () => {
    assert(Transaction.modelName === 'Transaction', 'Expected model name "Transaction"');
  });

  await it('GateLog model: loads and is a Mongoose model', () => {
    assert(GateLog.modelName === 'GateLog', 'Expected model name "GateLog"');
  });

  await it('Alert model: loads and is a Mongoose model', () => {
    assert(Alert.modelName === 'Alert', 'Expected model name "Alert"');
  });

  // ════════════════════════════════════════
  // PHASE 2 — Models: Schema Validation
  // ════════════════════════════════════════
  console.log('\n── PHASE 2B: Model Schema Validation ────────\n');

  await it('User: rejects doc with missing name', async () => {
    const u = new User({ mobile: '9111111111', role: 'passenger' });
    const err = u.validateSync();
    assert(err && err.errors.name, 'Should have validation error on name');
  });

  await it('User: rejects doc with invalid mobile (non-Indian)', async () => {
    const u = new User({ name: 'Test', mobile: '1234567890', role: 'passenger' });
    const err = u.validateSync();
    assert(err && err.errors.mobile, 'Should reject non-Indian mobile format');
  });

  await it('User: accepts doc with valid Indian mobile', async () => {
    const u = new User({ name: 'Test', mobile: '9876543210', role: 'passenger' });
    const err = u.validateSync();
    assert(!err, `Unexpected validation error: ${err}`);
  });

  await it('User: rejects invalid role enum', async () => {
    const u = new User({ name: 'Test', mobile: '9876543210', role: 'superadmin' });
    const err = u.validateSync();
    assert(err && err.errors.role, 'Should reject unknown role');
  });

  await it('User: defaults walletBalance to 0', () => {
    const u = new User({ name: 'Test', mobile: '9876543210' });
    assert(u.walletBalance === 0, `Expected 0, got ${u.walletBalance}`);
  });

  await it('Station: rejects doc with missing code', async () => {
    const s = new Station({ name: 'Test Station', lat: 23.0, lng: 72.5 });
    const err = s.validateSync();
    assert(err && err.errors.code, 'Should have validation error on code');
  });

  await it('Station: defaults isActive to true', () => {
    const s = new Station({ name: 'X', code: 'TST', lat: 23, lng: 72 });
    assert(s.isActive === true, 'isActive should default to true');
  });

  await it('Route: rejects route with fewer than 2 stops', async () => {
    const anyStationId = new mongoose.Types.ObjectId();
    const r = new Route({
      name: 'Test Route',
      stops: [{ stationId: anyStationId, order: 1, distanceFromPrevKm: 0 }],
    });
    const err = r.validateSync();
    assert(err && err.errors.stops, 'Should reject route with only 1 stop');
  });

  await it('Route: schedule defaults are set', () => {
    const id1 = new mongoose.Types.ObjectId();
    const id2 = new mongoose.Types.ObjectId();
    const r = new Route({
      name: 'Test',
      stops: [
        { stationId: id1, order: 1, distanceFromPrevKm: 0 },
        { stationId: id2, order: 2, distanceFromPrevKm: 3 },
      ],
    });
    assert(r.schedule.firstBusTime === '05:30', 'firstBusTime should default to 05:30');
    assert(r.schedule.frequencyMinutes === 12, 'frequencyMinutes should default to 12');
  });

  await it('Bus: rejects invalid status enum', async () => {
    const b = new Bus({
      busNumber: 'GJ01TEST',
      routeId: new mongoose.Types.ObjectId(),
      totalSeats: 40,
      status: 'broken',
    });
    const err = b.validateSync();
    assert(err && err.errors.status, 'Should reject unknown status');
  });

  await it('Bus: defaults bookedSeats to 0', () => {
    const b = new Bus({
      busNumber: 'GJ01TEST',
      routeId: new mongoose.Types.ObjectId(),
      totalSeats: 40,
    });
    assert(b.bookedSeats === 0, 'bookedSeats should default to 0');
  });

  await it('Bus: virtual availableSeats works correctly', () => {
    const b = new Bus({
      busNumber: 'GJ01TEST',
      routeId: new mongoose.Types.ObjectId(),
      totalSeats: 40,
      bookedSeats: 15,
    });
    assert(b.availableSeats === 25, `Expected 25, got ${b.availableSeats}`);
  });

  await it('Booking: rejects seats > 6', async () => {
    const b = new Booking({
      userId: new mongoose.Types.ObjectId(),
      busId: new mongoose.Types.ObjectId(),
      fromStationId: new mongoose.Types.ObjectId(),
      toStationId: new mongoose.Types.ObjectId(),
      seats: 7,
      fare: 20,
      paymentMethod: 'card',
    });
    const err = b.validateSync();
    assert(err && err.errors.seats, 'Should reject seats > 6');
  });

  await it('Booking: rejects invalid paymentMethod', async () => {
    const b = new Booking({
      userId: new mongoose.Types.ObjectId(),
      busId: new mongoose.Types.ObjectId(),
      fromStationId: new mongoose.Types.ObjectId(),
      toStationId: new mongoose.Types.ObjectId(),
      seats: 2,
      fare: 20,
      paymentMethod: 'cash', // invalid
    });
    const err = b.validateSync();
    assert(err && err.errors.paymentMethod, 'Should reject invalid paymentMethod');
  });

  await it('Booking: defaults status to confirmed', () => {
    const b = new Booking({
      userId: new mongoose.Types.ObjectId(),
      busId: new mongoose.Types.ObjectId(),
      fromStationId: new mongoose.Types.ObjectId(),
      toStationId: new mongoose.Types.ObjectId(),
      seats: 1,
      fare: 15,
      paymentMethod: 'card',
    });
    assert(b.status === 'confirmed', `Expected "confirmed", got "${b.status}"`);
  });

  await it('Transaction: rejects invalid type enum', async () => {
    const t = new Transaction({
      userId: new mongoose.Types.ObjectId(),
      type: 'transfer',
      amount: 100,
      description: 'Test',
    });
    const err = t.validateSync();
    assert(err && err.errors.type, 'Should reject type "transfer"');
  });

  await it('Alert: rejects invalid severity', async () => {
    const a = new Alert({
      type: 'delay',
      message: 'Test alert',
      severity: 'extreme',
    });
    const err = a.validateSync();
    assert(err && err.errors.severity, 'Should reject severity "extreme"');
  });

  await it('Alert: defaults resolved to false', () => {
    const a = new Alert({ type: 'general', message: 'Test alert', severity: 'info' });
    assert(a.resolved === false, 'resolved should default to false');
  });

  await it('GateLog: rejects invalid method enum', async () => {
    const g = new GateLog({
      bookingId: new mongoose.Types.ObjectId(),
      stationId: new mongoose.Types.ObjectId(),
      method: 'nfc',
    });
    const err = g.validateSync();
    assert(err && err.errors.method, 'Should reject method "nfc"');
  });

  // ════════════════════════════════════════
  // PHASE 2 — Seed Data Integrity
  // ════════════════════════════════════════
  console.log('\n── PHASE 2C: Seeded Data Integrity ──────────\n');

  await it('Stations: 8 records in DB', async () => {
    const count = await Station.countDocuments();
    assert(count === 8, `Expected 8 stations, found ${count}`);
  });

  await it('Stations: all have valid lat/lng', async () => {
    const stations = await Station.find();
    for (const s of stations) {
      assert(typeof s.lat === 'number' && typeof s.lng === 'number',
        `Station ${s.name} has invalid lat/lng`);
      assert(s.lat >= 22 && s.lat <= 24,
        `Station ${s.name} lat out of Ahmedabad range: ${s.lat}`);
    }
  });

  await it('Stations: all have unique codes', async () => {
    const stations = await Station.find();
    const codes = stations.map((s) => s.code);
    const unique = new Set(codes);
    assert(unique.size === codes.length, 'Duplicate station codes found');
  });

  await it('Routes: 3 records in DB', async () => {
    const count = await Route.countDocuments();
    assert(count === 3, `Expected 3 routes, found ${count}`);
  });

  await it('Routes: all have at least 2 stops', async () => {
    const routes = await Route.find();
    for (const r of routes) {
      assert(r.stops.length >= 2, `Route "${r.name}" has fewer than 2 stops`);
    }
  });

  await it('Routes: all stops have valid stationId references', async () => {
    const routes = await Route.find();
    const stationIds = (await Station.find()).map((s) => s._id.toString());
    for (const r of routes) {
      for (const stop of r.stops) {
        assert(
          stationIds.includes(stop.stationId.toString()),
          `Route "${r.name}" stop references unknown stationId ${stop.stationId}`
        );
      }
    }
  });

  await it('Buses: 10 records in DB', async () => {
    const count = await Bus.countDocuments();
    assert(count === 10, `Expected 10 buses, found ${count}`);
  });

  await it('Buses: all reference valid routes', async () => {
    const buses = await Bus.find();
    const routeIds = (await Route.find()).map((r) => r._id.toString());
    for (const b of buses) {
      assert(routeIds.includes(b.routeId.toString()),
        `Bus ${b.busNumber} references unknown routeId ${b.routeId}`);
    }
  });

  await it('Buses: bookedSeats never exceeds totalSeats', async () => {
    const buses = await Bus.find();
    for (const b of buses) {
      assert(b.bookedSeats <= b.totalSeats,
        `Bus ${b.busNumber}: bookedSeats (${b.bookedSeats}) > totalSeats (${b.totalSeats})`);
    }
  });

  await it('Buses: all have valid status enum values', async () => {
    const buses = await Bus.find();
    const valid = ['on-time', 'delayed', 'cancelled'];
    for (const b of buses) {
      assert(valid.includes(b.status), `Bus ${b.busNumber} has invalid status: ${b.status}`);
    }
  });

  await it('Users: 21 records in DB (20 passengers + 1 admin)', async () => {
    const count = await User.countDocuments();
    assert(count === 21, `Expected 21 users, found ${count}`);
  });

  await it('Users: exactly 1 admin', async () => {
    const count = await User.countDocuments({ role: 'admin' });
    assert(count === 1, `Expected 1 admin, found ${count}`);
  });

  await it('Users: admin mobile is 9999999999', async () => {
    const admin = await User.findOne({ role: 'admin' });
    assert(admin && admin.mobile === '9999999999',
      `Admin mobile mismatch: got ${admin?.mobile}`);
  });

  await it('Users: 15 passengers have cardUIDs', async () => {
    const count = await User.countDocuments({ role: 'passenger', cardUID: { $exists: true } });
    assert(count === 15, `Expected 15 card users, found ${count}`);
  });

  await it('Users: card-holding passengers all have walletBalance > 0', async () => {
    const cardUsers = await User.find({ role: 'passenger', cardUID: { $exists: true } });
    for (const u of cardUsers) {
      assert(u.walletBalance > 0,
        `Passenger ${u.name} has card but walletBalance is ${u.walletBalance}`);
    }
  });

  await it('Users: card UIDs are all unique', async () => {
    const cardUsers = await User.find({ cardUID: { $exists: true } });
    const uids = cardUsers.map((u) => u.cardUID);
    const unique = new Set(uids);
    assert(unique.size === uids.length, 'Duplicate cardUIDs found');
  });

  await it('Bookings: 9 records in DB', async () => {
    const count = await Booking.countDocuments();
    assert(count === 9, `Expected 9 bookings, found ${count}`);
  });

  await it('Bookings: 6 card + 3 QR', async () => {
    const card = await Booking.countDocuments({ paymentMethod: 'card' });
    const qr   = await Booking.countDocuments({ paymentMethod: 'qr' });
    assert(card === 6, `Expected 6 card bookings, got ${card}`);
    assert(qr === 3, `Expected 3 QR bookings, got ${qr}`);
  });

  await it('Bookings: QR bookings have qrToken', async () => {
    const qrBookings = await Booking.find({ paymentMethod: 'qr' });
    for (const b of qrBookings) {
      assert(b.qrToken, `QR booking ${b._id} is missing qrToken`);
    }
  });

  await it('Bookings: card bookings have status "used"', async () => {
    const cardBookings = await Booking.find({ paymentMethod: 'card' });
    for (const b of cardBookings) {
      assert(b.status === 'used', `Card booking ${b._id} status is "${b.status}", expected "used"`);
    }
  });

  await it('Transactions: 6 records in DB', async () => {
    const count = await Transaction.countDocuments();
    assert(count === 6, `Expected 6 transactions, found ${count}`);
  });

  await it('Transactions: all are type "debit"', async () => {
    const nonDebit = await Transaction.countDocuments({ type: { $ne: 'debit' } });
    assert(nonDebit === 0, `Found ${nonDebit} non-debit transactions (should be 0 in seed)`);
  });

  await it('GateLogs: 6 records in DB', async () => {
    const count = await GateLog.countDocuments();
    assert(count === 6, `Expected 6 gate logs, found ${count}`);
  });

  await it('GateLogs: all reference valid bookings', async () => {
    const logs = await GateLog.find();
    const bookingIds = (await Booking.find()).map((b) => b._id.toString());
    for (const log of logs) {
      assert(
        bookingIds.includes(log.bookingId.toString()),
        `GateLog ${log._id} references unknown booking ${log.bookingId}`
      );
    }
  });

  await it('Alerts: 4 records in DB', async () => {
    const count = await Alert.countDocuments();
    assert(count === 4, `Expected 4 alerts, found ${count}`);
  });

  await it('Alerts: 3 unresolved, 1 resolved', async () => {
    const unresolved = await Alert.countDocuments({ resolved: false });
    const resolved   = await Alert.countDocuments({ resolved: true });
    assert(unresolved === 3, `Expected 3 unresolved alerts, got ${unresolved}`);
    assert(resolved === 1, `Expected 1 resolved alert, got ${resolved}`);
  });

  // ════════════════════════════════════════
  // PHASE 2D — Cross-collection population (Mongoose populate)
  // ════════════════════════════════════════
  console.log('\n── PHASE 2D: Mongoose Populate / Joins ──────\n');

  await it('Route.populate(stops.stationId): stop names resolve correctly', async () => {
    const route = await Route.findOne().populate('stops.stationId');
    assert(route, 'No route found');
    const firstStop = route.stops[0].stationId;
    assert(firstStop && firstStop.name, `Stop did not populate — got: ${JSON.stringify(firstStop)}`);
  });

  await it('Bus.populate(routeId): route name resolves', async () => {
    const bus = await Bus.findOne().populate('routeId');
    assert(bus, 'No bus found');
    assert(bus.routeId && bus.routeId.name,
      `routeId did not populate — got: ${JSON.stringify(bus.routeId)}`);
  });

  await it('Booking.populate(userId, busId, fromStationId, toStationId)', async () => {
    const booking = await Booking.findOne()
      .populate('userId', 'name mobile')
      .populate('busId', 'busNumber')
      .populate('fromStationId', 'name code')
      .populate('toStationId', 'name code');
    assert(booking, 'No booking found');
    assert(booking.userId && booking.userId.name,  'userId did not populate');
    assert(booking.busId  && booking.busId.busNumber, 'busId did not populate');
    assert(booking.fromStationId && booking.fromStationId.name, 'fromStationId did not populate');
    assert(booking.toStationId   && booking.toStationId.name,   'toStationId did not populate');
  });

  await it('GateLog.populate(bookingId, stationId)', async () => {
    const log = await GateLog.findOne()
      .populate('bookingId')
      .populate('stationId', 'name code');
    assert(log, 'No gate log found');
    assert(log.bookingId && log.bookingId._id, 'bookingId did not populate');
    assert(log.stationId && log.stationId.name, 'stationId did not populate');
  });

  await it('Transaction.populate(userId, bookingId)', async () => {
    const tx = await Transaction.findOne().populate('userId', 'name').populate('bookingId');
    assert(tx, 'No transaction found');
    assert(tx.userId && tx.userId.name, 'userId did not populate');
    assert(tx.bookingId && tx.bookingId._id, 'bookingId did not populate');
  });

  // ════════════════════════════════════════
  // PHASE 1 — Socket.io initialisation
  // ════════════════════════════════════════
  console.log('\n── PHASE 1: Socket.io Initialisation ────────\n');

  await it('Socket.io: initSocket runs without throwing', () => {
    const initSocket = require('../socket/index');
    // mock io object
    const connections = [];
    const mockIo = {
      on: (event, cb) => connections.push({ event, cb }),
    };
    initSocket(mockIo);
    assert(connections.length > 0, 'initSocket did not register any connection handler');
    assert(connections[0].event === 'connection', 'First event should be "connection"');
  });

  // ────────────────────────────────────────
  // Summary
  // ────────────────────────────────────────
  await mongoose.disconnect();

  const total = passed + failed;
  console.log('\n════════════════════════════════════════════');
  console.log(`  Results: ${passed}/${total} passed`);
  if (failed > 0) {
    console.log(`\n  ❌ ${failed} test(s) FAILED:`);
    errors.forEach((e) => console.log(`     • ${e.label}\n       ${e.message}`));
  } else {
    console.log('\n  🎉 All tests passed! Phase 1 & 2 are solid.');
  }
  console.log('════════════════════════════════════════════\n');

  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('\n💥 Test runner crashed:', err);
  process.exit(1);
});
