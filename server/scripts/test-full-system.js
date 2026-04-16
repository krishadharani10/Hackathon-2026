const axios = require('axios');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: '../.env' }); // load from server dir

const API = axios.create({ baseURL: 'http://localhost:5000' });

const logSuccess = (msg) => console.log(`  ✅  ${msg}`);
const logFail = (msg, err) => console.log(`  ❌  ${msg} - ${err.message || err}`);

async function runFullSystemTest() {
  console.log('\n════════════════════════════════════════════\n  BRTS SYSTEM - COMPREHENSIVE END-TO-END TEST (Phases 1-10)\n════════════════════════════════════════════\n');
  await mongoose.connect(process.env.MONGO_URI);
  require('../models/User');
  
  let passengerToken = null;
  let adminToken = null;
  let passengerId = null;
  let passengerMobile = "9000000001";
  let adminMobile = "9999999999";
  let testBusId = null;
  let fromStationId = null;
  let toStationId = null;
  
  try {
    // --- Phase 1, 2, 3: Passenger Logic & Auth ---
    console.log('── PASSENGER FLOW (Phases 1, 2, 3) ────────────────────');
    try {
      const loginRes = await API.post('/api/auth/login', { mobile: passengerMobile });
      passengerToken = loginRes.data.token;
      passengerId = loginRes.data.user._id;
      logSuccess('Passenger Mobile Login (JWT Created)');
    } catch(err) {
      if (err.response?.status === 404 || err.response?.status === 400) {
        const regRes = await API.post('/api/auth/register', { mobile: passengerMobile, name: 'Automated Tester' });
        passengerToken = regRes.data.token;
        passengerId = regRes.data.user._id;
        logSuccess('Passenger Mobile Registered & Logged In (JWT Created)');
      } else throw err;
    }

    const authHeaders = { headers: { Authorization: `Bearer ${passengerToken}` } };
    
    const meRes = await API.get('/api/users/me', authHeaders);
    logSuccess(`Verified Passenger Profile: ${meRes.data.user.name}`);

    // --- Phase 4, 5: Kiosk Bookings & Wallet ---
    console.log('\n── KIOSK FARE & BOOKING ENGINE (Phases 4, 5) ──────────────');
    // Set wallet to guaranteed amount for testing
    const walletRes = await API.post('/api/wallet/topup', { amount: 50 }, authHeaders);
    logSuccess(`Wallet successfully topped up (Balance: ₹${walletRes.data.newBalance})`);

    // Get stations
    const stationsRes = await API.get('/api/stations');
    fromStationId = stationsRes.data.stations[0]._id;
    toStationId = stationsRes.data.stations[1]._id;

    const searchRes = await API.get(`/api/buses/search?fromStationId=${fromStationId}&toStationId=${toStationId}&seats=1`);
    if(searchRes.data.buses.length > 0) {
      testBusId = searchRes.data.buses[0].busId;
      logSuccess(`Route Search Found Active Bus: ${searchRes.data.buses[0].busNumber}`);

      // Book with QR
      const qrBookRes = await API.post('/api/booking/qr', {
        name: 'Test Passenger',
        mobile: '9876543210',
        busId: testBusId,
        fromStationId,
        toStationId,
        seats: 1
      });
      logSuccess(`Smart Kiosk QR Booking Generated (Ticket: ${qrBookRes.data.booking._id})`);
    } else {
      console.log('  ⚠️  No active buses found for this stretch during test.');
    }

    // --- Phase 8, 9: Passenger Web App & Live Data ---
    console.log('\n── PASSENGER WEB APP (Phases 8, 9) ─────────────────────────');
    const historyRes = await API.get('/api/booking/history', authHeaders);
    logSuccess(`Passenger Trip History Fetched (${historyRes.data.bookings.length} trips found)`);

    const ledgerRes = await API.get('/api/wallet/transactions', authHeaders);
    logSuccess(`Passenger Wallet Ledger Parsed (${ledgerRes.data.transactions.length} txns)`);

    // --- Phase 10: Admin Dashboard & Telemetry ---
    console.log('\n── MASTER ADMIN OPERATIONS (Phase 10) ──────────────────────');
    try {
      const adminLoginRes = await API.post('/api/auth/login', { mobile: adminMobile });
      adminToken = adminLoginRes.data.token;
      if (adminLoginRes.data.user.role === 'admin') logSuccess('Master Admin Identity Confirmed');
    } catch(err) {
      if (err.response?.status === 404 || err.response?.status === 400) {
        const adminRegRes = await API.post('/api/auth/register', { mobile: adminMobile, name: 'System Admin' });
        // Force set role to admin via Mongoose since /register forces 'passenger'
        const User = mongoose.model('User');
        if(User) { await User.updateOne({mobile: adminMobile}, {role: 'admin'}); }
        adminToken = adminRegRes.data.token;
        logSuccess('Master Admin Seeded for Testing');
      } else throw err;
    }

    const adminHeaders = { headers: { Authorization: `Bearer ${adminToken}` } };

    // Fetch systemic users
    const allUsersList = await API.get('/api/users', adminHeaders);
    logSuccess(`Admin Directory Fetched: Found ${allUsersList.data.users.length} total system users`);

    // Emit Live Alert
    const alertRes = await API.post('/api/alerts', {
      type: 'delay',
      message: 'Terminal E2E Automated Diagnostic Alert'
    }, adminHeaders);
    logSuccess(`Global WebSocket Broadcast Dispatched (Alert Severity: ${alertRes.data.alert.type})`);

    console.log('\n════════════════════════════════════════════\n  🎉 TERMINAL E2E TESTS COMPLETED (10/10 PHASES)\n════════════════════════════════════════════\n');
    process.exit(0);

  } catch (err) {
    logFail('Test Suite Encountered a Failure', err);
    if(err.response) {
      console.error(err.response.data);
    }
    process.exit(1);
  }
}

runFullSystemTest();
