/**
 * seed.js — Populate the BRTS database with realistic Ahmedabad test data
 *
 * Run with:  node scripts/seed.js
 *
 * Seeds:
 *  - 5 stations (real Ahmedabad BRTS corridors)
 *  - 3 routes with stop sequences and inter-stop distances
 *  - 10 buses assigned to routes with GPS starting positions
 *  - 20 passengers (15 with RFID card + wallet, 5 without cards)
 *  - 1 admin user
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { v4: uuidv4 } = require('uuid');

// When run as `node scripts/seed.js` from server/, __dirname = server/scripts
// .env lives in server/ → go one level up
const path = require('path');
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// Models
const User        = require('../models/User');
const Station     = require('../models/Station');
const Route       = require('../models/Route');
const Bus         = require('../models/Bus');
const Booking     = require('../models/Booking');
const Transaction = require('../models/Transaction');
const GateLog     = require('../models/GateLog');
const Alert       = require('../models/Alert');

// ─────────────────────────────────────────────
// 1. STATIONS — Real Ahmedabad BRTS stops
// ─────────────────────────────────────────────
const stationData = [
  {
    name: 'Kalupur (Railway Station)',
    code: 'KAL',
    lat: 23.0216,
    lng: 72.5988,
    isActive: true,
  },
  {
    name: 'Naroda Patiya',
    code: 'NAR',
    lat: 23.0623,
    lng: 72.6424,
    isActive: true,
  },
  {
    name: 'Bodakdev',
    code: 'BOD',
    lat: 23.0391,
    lng: 72.5090,
    isActive: true,
  },
  {
    name: 'Vastral Gam',
    code: 'VAS',
    lat: 22.9997,
    lng: 72.6710,
    isActive: true,
  },
  {
    name: 'Thaltej Gam',
    code: 'THA',
    lat: 23.0545,
    lng: 72.4971,
    isActive: true,
  },
  {
    name: 'Maninagar',
    code: 'MAN',
    lat: 22.9972,
    lng: 72.6067,
    isActive: true,
  },
  {
    name: 'Iscon Circle',
    code: 'ISC',
    lat: 23.0301,
    lng: 72.5049,
    isActive: true,
  },
  {
    name: 'Sabarmati',
    code: 'SAB',
    lat: 23.0753,
    lng: 72.5818,
    isActive: true,
  },
];

// ─────────────────────────────────────────────
// Helper: pick random integer between min and max (inclusive)
// ─────────────────────────────────────────────
const randInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

// ─────────────────────────────────────────────
// Helper: random RFID hex UID
// ─────────────────────────────────────────────
const randUID = () =>
  [...Array(8)]
    .map(() => Math.floor(Math.random() * 16).toString(16).toUpperCase())
    .join('');

// ─────────────────────────────────────────────
// Helper: ETA a few minutes from now
// ─────────────────────────────────────────────
const etaMinutes = (min) => {
  const d = new Date();
  d.setMinutes(d.getMinutes() + min);
  return d;
};

// ─────────────────────────────────────────────
// MAIN SEED FUNCTION
// ─────────────────────────────────────────────
async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB connected');

    // ── Wipe existing data ──────────────────────
    await Promise.all([
      User.deleteMany({}),
      Station.deleteMany({}),
      Route.deleteMany({}),
      Bus.deleteMany({}),
      Booking.deleteMany({}),
      Transaction.deleteMany({}),
      GateLog.deleteMany({}),
      Alert.deleteMany({}),
    ]);
    // Drop and recreate all indexes to ensure schema changes are applied cleanly
    const modelsToClear = [User, Station, Route, Bus, Booking, Transaction, GateLog, Alert];
    await Promise.all(
      modelsToClear.map((M) => M.collection.dropIndexes().catch(() => {}))
    );
    await Promise.all(modelsToClear.map((M) => M.syncIndexes()));
    console.log('🗑️  Cleared all existing collections and re-synced indexes');

    // ── 1. Insert Stations ──────────────────────
    const stations = await Station.insertMany(stationData);
    console.log(`✅ Inserted ${stations.length} stations`);

    // Map code → _id for convenience
    const S = {};
    stations.forEach((s) => (S[s.code] = s._id));

    // ── 2. Insert Routes ────────────────────────
    const routeDefs = [
      {
        name: 'Route 1 — Kalupur ↔ Naroda',
        stops: [
          { stationId: S['KAL'], order: 1, distanceFromPrevKm: 0 },
          { stationId: S['SAB'], order: 2, distanceFromPrevKm: 6.2 },
          { stationId: S['NAR'], order: 3, distanceFromPrevKm: 7.8 },
        ],
        schedule: { firstBusTime: '05:30', lastBusTime: '23:00', frequencyMinutes: 10 },
        isActive: true,
      },
      {
        name: 'Route 2 — Kalupur ↔ Vastral Gam',
        stops: [
          { stationId: S['KAL'], order: 1, distanceFromPrevKm: 0 },
          { stationId: S['MAN'], order: 2, distanceFromPrevKm: 4.5 },
          { stationId: S['VAS'], order: 3, distanceFromPrevKm: 8.1 },
        ],
        schedule: { firstBusTime: '05:45', lastBusTime: '22:45', frequencyMinutes: 12 },
        isActive: true,
      },
      {
        name: 'Route 3 — Thaltej ↔ Bodakdev ↔ Iscon',
        stops: [
          { stationId: S['THA'], order: 1, distanceFromPrevKm: 0 },
          { stationId: S['BOD'], order: 2, distanceFromPrevKm: 3.7 },
          { stationId: S['ISC'], order: 3, distanceFromPrevKm: 2.4 },
        ],
        schedule: { firstBusTime: '06:00', lastBusTime: '22:00', frequencyMinutes: 15 },
        isActive: true,
      },
    ];

    const routes = await Route.insertMany(routeDefs);
    console.log(`✅ Inserted ${routes.length} routes`);

    // ── 3. Insert Buses ─────────────────────────
    // Route 1 → 4 buses, Route 2 → 3 buses, Route 3 → 3 buses = 10 total
    const busDefs = [
      // Route 1
      {
        busNumber: 'GJ01RT0001',
        routeId: routes[0]._id,
        totalSeats: 40,
        bookedSeats: randInt(0, 20),
        currentLat: 23.0216,
        currentLng: 72.5988,
        nextStationETA: etaMinutes(randInt(2, 8)),
        status: 'on-time',
        routeCoordIndex: 0,
      },
      {
        busNumber: 'GJ01RT0002',
        routeId: routes[0]._id,
        totalSeats: 40,
        bookedSeats: randInt(0, 15),
        currentLat: 23.0450,
        currentLng: 72.6200,
        nextStationETA: etaMinutes(randInt(4, 12)),
        status: 'on-time',
        routeCoordIndex: 5,
      },
      {
        busNumber: 'GJ01RT0003',
        routeId: routes[0]._id,
        totalSeats: 35,
        bookedSeats: randInt(0, 10),
        currentLat: 23.0580,
        currentLng: 72.6350,
        nextStationETA: etaMinutes(randInt(6, 14)),
        status: 'delayed',
        routeCoordIndex: 10,
      },
      {
        busNumber: 'GJ01RT0004',
        routeId: routes[0]._id,
        totalSeats: 40,
        bookedSeats: randInt(5, 25),
        currentLat: 23.0623,
        currentLng: 72.6424,
        nextStationETA: etaMinutes(randInt(1, 5)),
        status: 'on-time',
        routeCoordIndex: 18,
      },

      // Route 2
      {
        busNumber: 'GJ01RT0005',
        routeId: routes[1]._id,
        totalSeats: 40,
        bookedSeats: randInt(0, 30),
        currentLat: 22.9972,
        currentLng: 72.6067,
        nextStationETA: etaMinutes(randInt(3, 10)),
        status: 'on-time',
        routeCoordIndex: 0,
      },
      {
        busNumber: 'GJ01RT0006',
        routeId: routes[1]._id,
        totalSeats: 35,
        bookedSeats: randInt(0, 20),
        currentLat: 23.0050,
        currentLng: 72.6300,
        nextStationETA: etaMinutes(randInt(5, 15)),
        status: 'on-time',
        routeCoordIndex: 8,
      },
      {
        busNumber: 'GJ01RT0007',
        routeId: routes[1]._id,
        totalSeats: 40,
        bookedSeats: randInt(10, 35),
        currentLat: 22.9997,
        currentLng: 72.6710,
        nextStationETA: etaMinutes(randInt(2, 6)),
        status: 'on-time',
        routeCoordIndex: 15,
      },

      // Route 3
      {
        busNumber: 'GJ01RT0008',
        routeId: routes[2]._id,
        totalSeats: 30,
        bookedSeats: randInt(0, 15),
        currentLat: 23.0545,
        currentLng: 72.4971,
        nextStationETA: etaMinutes(randInt(2, 7)),
        status: 'on-time',
        routeCoordIndex: 0,
      },
      {
        busNumber: 'GJ01RT0009',
        routeId: routes[2]._id,
        totalSeats: 30,
        bookedSeats: randInt(0, 10),
        currentLat: 23.0420,
        currentLng: 72.5030,
        nextStationETA: etaMinutes(randInt(4, 11)),
        status: 'delayed',
        routeCoordIndex: 6,
      },
      {
        busNumber: 'GJ01RT0010',
        routeId: routes[2]._id,
        totalSeats: 30,
        bookedSeats: randInt(5, 20),
        currentLat: 23.0301,
        currentLng: 72.5049,
        nextStationETA: etaMinutes(randInt(1, 4)),
        status: 'on-time',
        routeCoordIndex: 12,
      },
    ];

    const buses = await Bus.insertMany(busDefs);
    console.log(`✅ Inserted ${buses.length} buses`);

    // ── 4. Insert Users (Passengers + Admin) ───────────────
    const passengerNames = [
      'Arjun Patel', 'Priya Shah', 'Rahul Mehta', 'Neha Joshi',
      'Vikram Desai', 'Anjali Sharma', 'Rohan Thakkar', 'Pooja Agarwal',
      'Kiran Solanki', 'Deepak Trivedi', 'Manisha Parmar', 'Sanjay Gupta',
      'Rekha Nair', 'Amit Kumar', 'Sunita Yadav', // 15 with cards
      'Chirag Bhatt', 'Heena Prajapati', 'Nilesh Rathod',
      'Kavita Modi', 'Jayesh Panchal',             // 5 without cards
    ];

    const mobileBase = 9000000001;

    const userDocs = passengerNames.map((name, i) => {
      const hasCard = i < 15; // first 15 get cards
      return {
        name,
        mobile: String(mobileBase + i),
        ...(hasCard ? { cardUID: randUID(), walletBalance: randInt(50, 500) } : { walletBalance: 0 }),
        role: 'passenger',
      };
    });

    // Admin user
    userDocs.push({
      name: 'Admin BRTS',
      mobile: '9999999999',
      cardUID: null,
      walletBalance: 0,
      role: 'admin',
    });

    const users = await User.insertMany(userDocs);
    console.log(`✅ Inserted ${users.length} users (20 passengers + 1 admin)`);

    // ── 5. Sample Bookings (card + QR) ─────────────────────
    const cardUsers     = users.filter((u) => u.cardUID && u.role === 'passenger');
    const noCardUsers   = users.filter((u) => !u.cardUID && u.role === 'passenger');

    // Create a few card bookings (already-used historical entries)
    const sampleBookings = [];
    const sampleTransactions = [];
    const sampleGateLogs = [];

    for (let i = 0; i < 6; i++) {
      const user    = cardUsers[i % cardUsers.length];
      const bus     = buses[i % buses.length];
      const route   = routes.find((r) => r._id.equals(bus.routeId));
      const stop1   = route.stops[0];
      const stop2   = route.stops[route.stops.length - 1];
      const fare    = randInt(12, 30);

      const booking = {
        userId:        user._id,
        busId:         bus._id,
        fromStationId: stop1.stationId,
        toStationId:   stop2.stationId,
        seats:         1,
        fare,
        paymentMethod: 'card',
        // omit qrPayload and qrToken for card bookings (sparse index requires undefined, not null)
        status:        'used',
        bookedAt:      new Date(Date.now() - randInt(1, 120) * 60000),
      };
      sampleBookings.push(booking);
    }

    // A couple of QR bookings (confirmed/pending)
    for (let i = 0; i < 3; i++) {
      const user  = noCardUsers[i % noCardUsers.length];
      const bus   = buses[i % 3];
      const route = routes.find((r) => r._id.equals(bus.routeId));
      const fare  = randInt(12, 25);
      const token = uuidv4();

      sampleBookings.push({
        userId:        user._id,
        busId:         bus._id,
        fromStationId: route.stops[0].stationId,
        toStationId:   route.stops[route.stops.length - 1].stationId,
        seats:         1,
        fare,
        paymentMethod: 'qr',
        qrPayload:     null, // QR image generated at runtime
        qrToken:       token,
        status:        'confirmed',
        bookedAt:      new Date(),
        expiresAt:     new Date(Date.now() + 5 * 60000),
      });
    }

    const bookings = await Booking.insertMany(sampleBookings);
    console.log(`✅ Inserted ${bookings.length} sample bookings`);

    // Transactions for card bookings
    for (let i = 0; i < 6; i++) {
      const b    = bookings[i];
      const user = cardUsers[i % cardUsers.length];
      sampleTransactions.push({
        userId:      user._id,
        type:        'debit',
        amount:      b.fare,
        description: `Bus ticket — Booking #${b._id.toString().slice(-6)}`,
        bookingId:   b._id,
      });
    }

    await Transaction.insertMany(sampleTransactions);
    console.log(`✅ Inserted ${sampleTransactions.length} wallet transactions`);

    // Gate logs for used card bookings
    for (let i = 0; i < 6; i++) {
      const b = bookings[i];
      sampleGateLogs.push({
        bookingId:  b._id,
        stationId:  b.fromStationId,
        entryTime:  b.bookedAt,
        method:     'card',
      });
    }

    await GateLog.insertMany(sampleGateLogs);
    console.log(`✅ Inserted ${sampleGateLogs.length} gate logs`);

    // ── 6. Sample Alerts ────────────────────────
    await Alert.insertMany([
      {
        busId:    buses[2]._id,
        type:     'delay',
        message:  'Bus GJ01RT0003 is running 8 minutes late due to heavy traffic near Naroda.',
        severity: 'warning',
        resolved: false,
      },
      {
        busId:    buses[8]._id,
        type:     'delay',
        message:  'Bus GJ01RT0009 delayed by signal work near Bodakdev. Expect 10-minute delay.',
        severity: 'warning',
        resolved: false,
      },
      {
        busId:    null,
        type:     'weather',
        message:  'Light rain expected in Ahmedabad. Carry an umbrella. Buses may run slightly delayed.',
        severity: 'info',
        resolved: false,
      },
      {
        busId:    null,
        type:     'general',
        message:  'BRTS corridor maintenance on Route 3 scheduled for Sunday 2 AM–5 AM.',
        severity: 'info',
        resolved: true,
      },
    ]);
    console.log('✅ Inserted 4 sample alerts');

    // ── Done ────────────────────────────────────
    console.log('\n🎉  Seed complete! Summary:');
    console.log(`   Stations    : ${stations.length}`);
    console.log(`   Routes      : ${routes.length}`);
    console.log(`   Buses       : ${buses.length}`);
    console.log(`   Users       : ${users.length} (${cardUsers.length} with card, ${noCardUsers.length} without, 1 admin)`);
    console.log(`   Bookings    : ${bookings.length}`);
    console.log(`   Transactions: ${sampleTransactions.length}`);
    console.log(`   Gate Logs   : ${sampleGateLogs.length}`);
    console.log('\n📋  Admin credentials:');
    const admin = users.find((u) => u.role === 'admin');
    console.log(`   Mobile: ${admin.mobile}   Role: admin`);
    console.log('\n📋  Sample card user:');
    const sample = cardUsers[0];
    console.log(`   Name:    ${sample.name}`);
    console.log(`   Mobile:  ${sample.mobile}`);
    console.log(`   CardUID: ${sample.cardUID}`);
    console.log(`   Wallet:  ₹${sample.walletBalance}`);

    await mongoose.disconnect();
    console.log('\n✅ MongoDB disconnected. Done.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
