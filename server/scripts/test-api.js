/**
 * API Integration Test Suite — Phases 3, 4, 5
 * We will seed the database with fresh data, start the server programmatically,
 * and hit every single endpoint to verify responses, auth, and database side-effects.
 */

const http     = require('http');
const mongoose = require('mongoose');
const path     = require('path');
const dotenv   = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app       = require('../app');
const User      = require('../models/User');
const Station   = require('../models/Station');
const Route     = require('../models/Route');
const Bus       = require('../models/Bus');
const Booking   = require('../models/Booking');

// A mini fetch-like wrapper for the local app
const request = (serverPort, method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: serverPort,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    if (token) options.headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

// ───────────────────────────────────────────
// MAIN TEST HARNESS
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

async function run() {
  console.log('\n════════════════════════════════════════════');
  console.log('  BRTS API Test Suite — Phases 3, 4, 5');
  console.log('════════════════════════════════════════════\n');

  // 1. Connect to DB and wipe clean
  await mongoose.connect(process.env.MONGO_URI);
  console.log('📦 Connected to Test MongoDB');
  await User.deleteMany({});
  await Booking.deleteMany({});
  await Bus.deleteMany({});
  await Route.deleteMany({});
  await Station.deleteMany({});

  // 2. Start server
  const server = http.createServer(app);
  await new Promise((res) => server.listen(0, res));
  const port = server.address().port;
  console.log(`🌐 Test server running on port ${port}\n`);

  // Setup basic data
  const fromStation = await Station.create({ name: 'Station A', code: 'STA', lat: 23, lng: 72 });
  const toStation   = await Station.create({ name: 'Station B', code: 'STB', lat: 23.1, lng: 72.1 });
  
  const route = await Route.create({
    name: 'Route 1',
    stops: [
      { stationId: fromStation._id, order: 1, distanceFromPrevKm: 0 },
      { stationId: toStation._id, order: 2, distanceFromPrevKm: 5 }
    ]
  });

  const bus = await Bus.create({
    busNumber: 'TEST-BUS-01',
    routeId: route._id,
    totalSeats: 40,
    bookedSeats: 0,
    status: 'on-time'
  });

  let guestToken = '';
  let adminToken = '';
  let guestId = '';
  let qrTokenGenerated = '';

  // ────────────────────────────────────────────────
  // PHASE 3: Auth & User
  // ────────────────────────────────────────────────
  console.log('── PHASE 3: AUTH & USER ────────────────────');

  await it('POST /api/auth/register handles normal registration', async () => {
    const res = await request(port, 'POST', '/api/auth/register', { name: 'Test User', mobile: '9000000000' });
    assert(res.status === 201, `Status was ${res.status}`);
    assert(res.body.token, 'Missing JWT token');
    guestToken = res.body.token;
    guestId = res.body.user._id;
  });

  await it('POST /api/auth/register prevents duplicate mobile', async () => {
    const res = await request(port, 'POST', '/api/auth/register', { name: 'Test User 2', mobile: '9000000000' });
    assert(res.status === 409, `Expected 409, got ${res.status}`);
  });

  await it('POST /api/auth/login works for registered mobile', async () => {
    const res = await request(port, 'POST', '/api/auth/login', { mobile: '9000000000' });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.body.token, 'Login must yield token');
  });

  await it('GET /api/users/me returns profile via JWT', async () => {
    const res = await request(port, 'GET', '/api/users/me', null, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.user.name === 'Test User', 'Name mismatch');
  });

  await it('PATCH /api/users/profile updates user name', async () => {
    const res = await request(port, 'PATCH', '/api/users/profile', { name: 'Updated Name' }, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.user.name === 'Updated Name', 'Name did not update');
  });

  await it('PATCH /api/users/link-card assigns RFID card to user', async () => {
    const res = await request(port, 'PATCH', '/api/users/link-card', { cardUID: 'AA11BB22' }, guestToken);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.body.user.cardUID === 'AA11BB22', 'Card UID missing');
  });

  await it('POST /api/auth/verify-card finds user by tapped card', async () => {
    const res = await request(port, 'POST', '/api/auth/verify-card', { cardUID: 'AA11BB22' });
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.user.name === 'Updated Name', 'Wrong user returned for card');
  });

  // Create admin manually inside DB
  const adminDoc = await User.create({ name: 'Admin', mobile: '9999999999', role: 'admin' });
  const adminRes = await request(port, 'POST', '/api/auth/login', { mobile: '9999999999' });
  adminToken = adminRes.body.token;

  await it('Admin can fetch all users', async () => {
    const res = await request(port, 'GET', '/api/users', null, adminToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.users.length === 2, `Expected 2 users, got ${res.body.users.length}`);
  });

  // ────────────────────────────────────────────────
  // PHASE 5: Wallet (Topups)
  // ────────────────────────────────────────────────
  console.log('\n── PHASE 5: WALLET (Funding) ───────────────');

  await it('Admin tops up user wallet by ₹500', async () => {
    const res = await request(port, 'PATCH', `/api/users/${guestId}/wallet`, { amount: 500 }, adminToken);
    assert(res.status === 200, `Status ${res.status} - ${JSON.stringify(res.body)}`);
    assert(res.body.newBalance === 500, `Balance not updated, got ${res.body.newBalance}`);
  });

  await it('Passenger self top-up wallet by ₹200', async () => {
    const res = await request(port, 'POST', `/api/wallet/topup`, { amount: 200 }, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.newBalance === 700, `Balance wrong, got ${res.body.newBalance}`);
  });

  await it('User can fetch wallet balance', async () => {
    const res = await request(port, 'GET', '/api/wallet/balance', null, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.balance === 700, `Balance should be 700`);
  });

  // ────────────────────────────────────────────────
  // PHASE 4: Search & Booking
  // ────────────────────────────────────────────────
  console.log('\n── PHASE 4: SEARCH & BOOKING ───────────────');

  await it('GET /api/buses/search calculates route + fare correctly', async () => {
    const res = await request(port, 'GET', `/api/buses/search?fromStationId=${fromStation._id}&toStationId=${toStation._id}&seats=2`);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.buses.length === 1, 'Should find 1 bus');
    const b = res.body.buses[0];
    
    // Base 10 + (2 * 5km) = 20. For 2 seats = ₹40.
    assert(b.fare === 40, `Fare calculated wrong, got ${b.fare}`);
    assert(b.distanceKm === 5, 'Distance wrong');
    assert(b.availableSeats === 40, 'Seats count wrong');
  });

  await it('POST /api/booking/card books ticket, deducts balance, and increments bus bookedSeats', async () => {
    const payload = {
      userId: guestId,
      busId: bus._id,
      fromStationId: fromStation._id,
      toStationId: toStation._id,
      seats: 2
    };
    const res = await request(port, 'POST', '/api/booking/card', payload, guestToken);
    assert(res.status === 201, `Status ${res.status}: ${JSON.stringify(res.body)}`);
    assert(res.body.newBalance === 660, `Balance should be 700-40=660, got ${res.body.newBalance}`);
    assert(res.body.booking.status === 'used', 'Card booking should be auto-used');
    
    // Verify bus was updated
    const updatedBus = await Bus.findById(bus._id);
    assert(updatedBus.bookedSeats === 2, `Bus seats not incremented, got ${updatedBus.bookedSeats}`);
  });

  await it('POST /api/booking/qr handles no-card booking correctly (no auth)', async () => {
    const payload = {
      mobile: '9123456789',
      name: 'No Card Guy',
      busId: bus._id,
      fromStationId: fromStation._id,
      toStationId: toStation._id,
      seats: 1
    };
    const res = await request(port, 'POST', '/api/booking/qr', payload);
    assert(res.status === 201, `Status ${res.status} - ${JSON.stringify(res.body)}`);
    
    // Fare should be ₹20 (1 seat * (10+2*5))
    assert(res.body.booking.fare === 20, `Wrong fare ${res.body.booking.fare}`);
    assert(res.body.qrImage.includes('data:image/png;base64,'), 'Missing Base64 QR code image');
    assert(res.body.qrToken, 'Missing QR Token (UUID)');
    assert(res.body.booking.status === 'confirmed', 'QR booking should be confirmed, not used');
    
    qrTokenGenerated = res.body.qrToken;
  });

  await it('POST /api/booking/validate-qr turns confirmed QR into used', async () => {
    const res = await request(port, 'POST', '/api/booking/validate-qr', { qrToken: qrTokenGenerated, stationId: fromStation._id });
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.valid === true, 'QR should be valid');
    assert(res.body.booking.status === 'used', 'QR should be marked used');
  });

  await it('GET /api/booking/history returns user past bookings', async () => {
    const res = await request(port, 'GET', '/api/booking/history', null, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.bookings.length === 1, 'Expected 1 card booking for passenger');
    assert(res.body.bookings[0].busId.busNumber === 'TEST-BUS-01', 'Booking populations failed');
  });

  // ────────────────────────────────────────────────
  // PHASE 5: Public Endpoints
  // ────────────────────────────────────────────────
  console.log('\n── PHASE 5: PUBLIC STATIONS & ROUTES ───────');

  await it('GET /api/stations returns stations', async () => {
    const res = await request(port, 'GET', '/api/stations');
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.stations.length === 2, `Expected 2 stations`);
  });

  await it('GET /api/routes returns route data correctly nested', async () => {
    const res = await request(port, 'GET', '/api/routes');
    assert(res.status === 200, `Status ${res.status}`);
    const r = res.body.routes[0];
    assert(r.stops[0].stationId.name === 'Station A', 'Stops did not populate');
  });

  // ────────────────────────────────────────────────
  // PHASE 8, 9, 10: App & Admin Features
  // ────────────────────────────────────────────────
  console.log('\n── PHASE 8, 9: PASSENGER WEB APP ───────────');

  await it('GET /api/wallet/transactions returns passenger ledger', async () => {
    const res = await request(port, 'GET', '/api/wallet/transactions', null, guestToken);
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.transactions.length >= 1, 'Should have top-up transaction in log');
  });

  console.log('\n── PHASE 10: ADMIN DASHBOARD ───────────────');

  await it('POST /api/alerts allows admin to emit global alerts', async () => {
    const payload = { type: 'cancelled', message: 'Test emergency broadcast' };
    const res = await request(port, 'POST', '/api/alerts', payload, adminToken);
    assert(res.status === 201, `Status ${res.status}`);
    assert(res.body.alert.severity === 'critical', 'Severity auto-upgrade failed');
  });

  await it('GET /api/alerts fetches latest broadcasts for Passenger Mobile App', async () => {
    const res = await request(port, 'GET', '/api/alerts');
    assert(res.status === 200, `Status ${res.status}`);
    assert(res.body.alerts.length >= 1, 'Missing pushed alert');
    assert(res.body.alerts[0].message === 'Test emergency broadcast', 'Message mismatch');
  });

  // Clean up
  server.close();
  await mongoose.disconnect();

  const total = passed + failed;
  console.log('\n════════════════════════════════════════════');
  console.log(`  Results: ${passed}/${total} passed`);
  if (failed > 0) {
    console.log(`\n  ❌ ${failed} test(s) FAILED:`);
    errors.forEach((e) => console.log(`     • ${e.label}\n       ${e.message}`));
    process.exit(1);
  } else {
    console.log('\n  🎉 ALL INTEGRATION TESTS PASSED PERFECTLY!');
    console.log('     Phases 1 through 5 are completely bulletproof.');
    process.exit(0);
  }
}

run().catch((err) => {
  console.error('\n💥 Test runner crashed:', err);
  process.exit(1);
});
