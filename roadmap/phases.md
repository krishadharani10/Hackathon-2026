# BRTS Smart System — Complete MERN Roadmap

---

## Phase 1 — Project setup, folder structure & environment

**Goal:** Get the entire mono-repo running with a working server, database connection, and all three frontend apps bootstrapped.

**Tasks:**
- Create root folder `brts-system/` with four subfolders: `server/`, `kiosk/`, `app/`, `admin/`
- Initialize `server/` with `npm init -y`, install core packages: `express mongoose dotenv cors jsonwebtoken bcryptjs uuid qrcode node-cron socket.io`
- Bootstrap `kiosk/`, `app/`, `admin/` using `npm create vite@latest -- --template react`, install `axios framer-motion react-router-dom` in each
- Create `.env` in server with `MONGO_URI`, `JWT_SECRET`, `PORT`, `KIOSK_STATION_ID`, `OPENWEATHER_API_KEY`
- Create `.env` in each frontend with `VITE_API_URL` pointing to backend
- Set up `server/config/db.js` — Mongoose connect with error handling and connection log
- Set up `server/app.js` — Express with `cors`, `express.json()`, global error handler middleware
- Set up `server/server.js` — HTTP server, attach Socket.io, call db connect, start listen
- Set up ESLint + Prettier config in all four packages
- Set up `nodemon` with `--watch src` for server dev

**Packages (server):** `express`, `mongoose`, `dotenv`, `cors`, `jsonwebtoken`, `bcryptjs`, `uuid`, `qrcode`, `node-cron`, `socket.io`

**Packages (each frontend):** `axios`, `framer-motion`, `react-router-dom`

**Status: ✅ COMPLETED**

---

## Phase 2 — Database schema design & seed data

**Goal:** Define every Mongoose model the system needs and populate the database with realistic test data.

**Models to create:**

`User.js`
- `name` String required
- `mobile` String unique required
- `cardUID` String unique sparse (null if no card)
- `walletBalance` Number default 0
- `role` enum: passenger | admin | kiosk, default passenger
- `createdAt` Date default now

`Station.js`
- `name` String required
- `code` String unique (e.g. KAL, NAR, BOD)
- `lat` Number, `lng` Number
- `isActive` Boolean default true

`Route.js`
- `name` String
- `stops` Array of `{ stationId: ObjectId ref Station, order: Number, distanceFromPrevKm: Number }`
- `isActive` Boolean

`Bus.js`
- `busNumber` String unique
- `routeId` ObjectId ref Route
- `totalSeats` Number
- `bookedSeats` Number default 0
- `currentLat` Number, `currentLng` Number
- `nextStationETA` Date
- `status` enum: on-time | delayed | cancelled, default on-time
- `routeCoordIndex` Number (tracks position in simulator)

`Booking.js`
- `userId` ObjectId ref User
- `busId` ObjectId ref Bus
- `fromStationId` ObjectId ref Station
- `toStationId` ObjectId ref Station
- `seats` Number
- `fare` Number
- `paymentMethod` enum: card | qr
- `qrPayload` String (base64 QR image, only for qr flow)
- `qrToken` String unique (uuid, used for gate validation)
- `status` enum: confirmed | used | expired, default confirmed
- `bookedAt` Date default now

`Transaction.js`
- `userId` ObjectId ref User
- `type` enum: debit | credit
- `amount` Number
- `description` String
- `bookingId` ObjectId ref Booking (optional)
- `createdAt` Date default now

`GateLog.js`
- `bookingId` ObjectId ref Booking
- `stationId` ObjectId ref Station
- `entryTime` Date
- `method` enum: card | qr

`Alert.js`
- `busId` ObjectId ref Bus (optional)
- `type` enum: delay | cancelled | rerouted | weather | general
- `message` String
- `severity` enum: info | warning | critical
- `resolved` Boolean default false
- `createdAt` Date default now

**Seed script** `server/scripts/seed.js`:
- 5 stations with real Ahmedabad BRTS coordinates
- 3 routes with stop sequences and distances
- 10 buses assigned to routes with GPS starting positions
- 20 users — 15 with cardUID and wallet balances between ₹50–₹500, 5 without cards
- 1 admin user

**Status: ✅ COMPLETED**

---

## Phase 3 — Auth & user management APIs

**Goal:** All endpoints for authenticating users, verifying RFID cards, and managing user profiles.

**Routes file:** `server/routes/auth.routes.js`, `server/routes/user.routes.js`

**Endpoints:**

`POST /api/auth/register`
- Body: `{ name, mobile }`
- Check if mobile already exists, if not create User
- Return JWT + user object

`POST /api/auth/login`
- Body: `{ mobile }`
- Find user by mobile, return JWT (OTP is stubbed — just accept any mobile for now, add real OTP in a later phase)
- Return: `{ token, user: { name, mobile, walletBalance, cardUID } }`

`POST /api/auth/verify-card`
- Body: `{ cardUID }`
- Find user by cardUID, return user profile + walletBalance
- Used by kiosk when RFID is tapped
- If no user found return 404 with message "Card not registered"

`PATCH /api/users/link-card`
- Protected route (passenger JWT)
- Body: `{ cardUID }`
- Check cardUID not already linked to another user, then save
- Return updated user

`GET /api/users/me`
- Protected route
- Return full user profile

`PATCH /api/users/profile`
- Protected route
- Body: `{ name }` (only allow name update for now)

**Middleware** `server/middleware/auth.middleware.js`:
- `verifyToken` — verify JWT, attach `req.user`
- `requireRole(...roles)` — check `req.user.role` is in allowed list

**Status: ✅ COMPLETED**

---

## Phase 4 — Bus search & booking APIs

**Goal:** The core transactional logic — searching available buses and creating bookings with payment deduction or QR generation.

**Routes file:** `server/routes/bus.routes.js`, `server/routes/booking.routes.js`

**Endpoints:**

`GET /api/buses/search?fromStationId=&toStationId=&seats=`
- Find routes that contain both fromStation and toStation in correct order
- For each matching route, find buses where `nextStationETA` is between now and now+15 minutes
- Filter to buses where `totalSeats - bookedSeats >= seats` requested
- Return array of: `{ busId, busNumber, availableSeats, nextStationETA, estimatedMinutes, fare }`
- Fare calculated via fareEngine service

`POST /api/booking/card`
- Protected (kiosk or passenger JWT)
- Body: `{ userId, busId, fromStationId, toStationId, seats }`
- Validate user wallet balance >= fare
- Use Mongoose session + transaction: deduct balance, create Booking, create Transaction, increment bus bookedSeats
- Create GateLog entry
- Return: `{ booking, newBalance, gateToken }`

`POST /api/booking/qr`
- No auth required (no-card flow)
- Body: `{ mobile, name, busId, fromStationId, toStationId, seats }`
- Find or create User by mobile
- Create Booking with status confirmed, generate `qrToken` (uuid)
- Generate QR code image (base64) encoding the qrToken
- Return: `{ booking, qrImage, qrToken, expiresAt }`

`POST /api/booking/validate-qr`
- Body: `{ qrToken }`
- Find booking by qrToken, check status is confirmed and not expired
- Update status to used, create GateLog
- Return: `{ valid: true, booking }`

`GET /api/booking/history`
- Protected (passenger JWT)
- Paginated, sorted newest first
- Return bookings with populated bus + station names

**Fare engine** `server/services/fareEngine.js`:
- Input: fromStationId, toStationId, route, seats
- Sum `distanceFromPrevKm` for all stops between from and to
- Fare = `Math.round((10 + 2 * totalKm) * seats)` — ₹10 base + ₹2/km

**Status: ✅ COMPLETED**

---

## Phase 5 — Wallet & stations APIs

**Goal:** Wallet top-up, transaction history, and all reference data endpoints that both frontends need.

**Endpoints:**

`GET /api/wallet/balance`
- Protected (passenger)
- Return `{ balance: Number }`

`POST /api/wallet/topup`
- Protected (passenger)
- Body: `{ amount }`
- Add amount to walletBalance, create Transaction of type credit
- (Razorpay webhook will replace this in a future phase — for now just add directly)
- Return `{ newBalance }`

`GET /api/wallet/transactions`
- Protected (passenger)
- Paginated transaction ledger, sorted newest first
- Return `{ transactions: [...], total, page }`

`GET /api/stations`
- Public
- Return all active stations

`GET /api/routes`
- Public
- Return all routes with stops populated with station name, code, lat, lng

`GET /api/schedule?routeId=`
- Public
- Return static timetable for a route (first bus, last bus, frequency in minutes)
- For now store schedule as a field on Route model

`GET /api/alerts`
- Public
- Return all unresolved alerts, sorted newest first

**Status: ✅ COMPLETED**

---

## Phase 6 — Kiosk UI — card flow

**Goal:** A fullscreen, touch-friendly kiosk interface that walks a card-holding passenger through booking in six steps.

**Step machine in `kiosk/src/App.jsx`:**

The entire kiosk is a step machine. One number `currentStep` controls which component renders. A `KioskContext` holds shared state: `user`, `booking`, `selectedBus`, `selectedDestination`, `seats`.

**Step 0 — Welcome screen (`StepWelcome.jsx`)**
- Full screen with two large buttons: "I have a card" and "I don't have a card"
- Pressing "I have a card" → go to Step 1
- Pressing "I don't have a card" → go to Step 10 (no-card flow)
- Auto-reset to this screen after 60 seconds of inactivity

**Step 1 — Tap card (`StepTapCard.jsx`)**
- Show animated card-tap graphic (pulsing ring SVG with Framer Motion)
- Below the animation, a hidden text input captures RFID UID (in production the RFID reader types the UID like a keyboard and presses Enter)
- On Enter: call `POST /api/auth/verify-card` with the UID
- On success: store user in context, go to Step 2
- On 404: show "Card not registered. Please use mobile number" with a back button

**Step 2 — User confirmation (`StepUserConfirm.jsx`)**
- Show: passenger name, masked mobile (e.g. +91 ●●●●●6789), wallet balance in large text
- Two buttons: "Confirm, continue" → Step 3, "Not me" → back to Step 1

**Step 3 — Journey details (`StepDestination.jsx`)**
- Departure station: auto-filled from `VITE_STATION_ID` env var (the station this kiosk is at), shown as read-only
- Destination: dropdown of all other stations from `GET /api/stations`
- Number of seats: +/- counter, min 1 max 6
- "Search buses" button → call `GET /api/buses/search`, go to Step 4

**Step 4 — Bus results (`StepBusResults.jsx`)**
- List of matching buses, each card showing: bus number, estimated arrival in minutes, available seats, fare for selected seats
- If no buses found: "No buses in the next 15 minutes. Please check the schedule."
- Tap a bus card to select it → highlight selected, enable "Confirm booking" button → Step 5

**Step 5 — Confirm booking (`StepConfirm.jsx`)**
- Summary: from station, to station, bus number, seats, fare to be deducted
- Current wallet balance shown
- New balance after deduction shown
- "Confirm & Pay" button → call `POST /api/booking/card`
- On success → Step 6
- On insufficient balance → show error inline with "Top up via app" message

**Step 6 — Success & gate open (`StepSuccess.jsx`)**
- Large green checkmark animation
- "Booking confirmed! ₹X deducted. New balance: ₹Y"
- Gate open animation — a simple SVG turnstile that rotates for 5 seconds
- Countdown bar showing 5s remaining
- After 5 seconds: gate closes animation, "Please enter the bus"
- After another 3 seconds: auto-reset to Step 0

**Idle timeout (`useIdleTimer.js` hook):**
- Listen to `mousemove`, `touchstart`, `keydown` events
- If no event for 60 seconds, reset context and return to Step 0
- Show a 10-second warning countdown before reset

**Status: ✅ COMPLETED**

---

## Phase 7 — Kiosk UI — no-card (QR) flow

**Goal:** Passengers without a card can book using just their mobile number and pay via QR code.

**This continues from Step 0 pressing "I don't have a card."**

**Step 10 — Mobile entry (`StepMobileEntry.jsx`)**
- Large numeric keypad (on-screen, since kiosk has no physical keyboard for this flow)
- 10-digit mobile number input with live formatting
- "Continue" button → check if user exists (by mobile), store result in context, go to Step 11 if new user, or skip to Step 3 if existing user

**Step 11 — Name entry (`StepNameEntry.jsx`)**
- Only shown for new users
- Full name input (on-screen keyboard or text input)
- "Continue" → creates user in context (not yet in DB — user created at booking time)

**Step 3, 4, 5 (shared with card flow)**
- Same destination, bus results, and confirm steps
- On Step 5 confirm: the booking summary shows "Payment: QR code" instead of wallet deduction
- "Generate QR" button → call `POST /api/booking/qr`

**Step 12 — QR payment (`StepQRPayment.jsx`)**
- Display the base64 QR image in large format
- Instructions: "Scan this QR with any UPI app to pay"
- Booking details shown below (bus number, route, seats)
- Countdown timer: QR expires in 5 minutes, live countdown displayed
- "Payment done? Tap to verify" button → call `POST /api/booking/validate-qr`
- On success → same Step 6 success screen with gate open animation

**Status: ✅ COMPLETED**

---

## Phase 8 — Passenger web app — auth, dashboard & wallet

**Goal:** The passenger-facing React web app with login, dashboard, wallet management, and trip history.

**Router setup in `app/src/App.jsx`:**
- Public routes: `/login`
- Protected routes (wrapped in auth check): `/`, `/wallet`, `/trips`, `/schedule`, `/tracking`, `/alerts`, `/link-card`, `/profile`
- If no JWT in localStorage, redirect to `/login`

**Login page (`pages/Login.jsx`):**
- Mobile number input
- "Send OTP" button (stub: just calls `POST /api/auth/login` with mobile, gets JWT back)
- Store JWT in localStorage, store user in AuthContext
- Redirect to `/`

**Dashboard (`pages/Dashboard.jsx`):**
- Top: greeting with user name
- Wallet balance card — large number, "Top up" shortcut button
- Last 3 trips summary (from booking history)
- Quick links: Schedule, Live Tracking, Alerts

**Wallet page (`pages/Wallet.jsx`):**
- Current balance in large format
- Top-up section: amount buttons (₹50, ₹100, ₹200, ₹500) + custom input → call `POST /api/wallet/topup`
- Transaction ledger below: scrollable list of debits (bookings) and credits (top-ups) with date, description, amount colored red/green
- Pagination: "Load more" button

**Trip history (`pages/TripHistory.jsx`):**
- Filterable list: All / This Week / This Month
- Each trip card: from station → to station, bus number, date and time, seats, fare, status badge (confirmed / used / expired)
- Tap a trip → expand to show full details

**Link card page (`pages/LinkCard.jsx`):**
- If user has no card: show input for RFID UID + "Link card" button → `PATCH /api/users/link-card`
- If user already has card: show "Card linked" with masked UID and "Unlink" option

**Profile page (`pages/Profile.jsx`):**
- Show name, mobile, card status
- Edit name inline
- Logout button — clear localStorage + AuthContext

**Status: ✅ COMPLETED**

---

## Phase 9 — Passenger app — live tracking, schedule & alerts

**Goal:** Real-time bus tracking on a map, static schedule viewer, weather-based alerts, and the bus alert feed.

**Bus schedule (`pages/BusSchedule.jsx`):**
- Dropdown to select route
- On select: fetch `GET /api/routes` and `GET /api/schedule?routeId=`
- Show stops as a vertical timeline: each stop with name, arrival time from first stop, distance
- Show frequency (e.g. "Every 12 minutes"), first bus, last bus
- Show current active buses on this route and their status

**Live tracking (`pages/LiveTracking.jsx`):**
- Leaflet.js map initialized with Ahmedabad center
- Fetch all buses from `GET /api/buses?active=true` for initial positions, plot markers
- Connect Socket.io client, subscribe to `busLocation` events
- On each event: update the corresponding bus marker position smoothly
- Tap a bus marker → show popup: bus number, route, ETA to next station, seats available
- Route polyline drawn on map using station coordinates

**ETA card (`components/ETACard.jsx`):**
- User selects their station from a dropdown
- Shows all buses approaching that station with estimated minutes until arrival
- Updates live as socket events come in

**Weather alerts (`hooks/useWeather.js`):**
- On app load, call OpenWeatherMap API for Ahmedabad current weather
- If rain, storm, or extreme conditions → show `AlertBanner` at top of app
- Message: "Heavy rain expected. Buses may be delayed on Route 1."

**Alerts feed (`pages/Alerts.jsx`):**
- Fetch `GET /api/alerts` on mount
- Socket.io: listen for `newAlert` events and prepend to list
- Each alert card: type badge (delay/cancelled/weather), message, bus number if applicable, time, severity color
- Resolved alerts shown in muted style at bottom

**Bus location simulator (server-side, `server/services/busSimulator.js`):**
- `node-cron` job runs every 10 seconds
- Each bus has an array of route coordinates (lat/lng for every 200m along the route)
- Simulator increments `routeCoordIndex`, updates `currentLat/Lng`, recalculates `nextStationETA`
- Emits `busLocation` event via Socket.io to all connected clients
- At end of route: resets to start (loop)

**Status: ✅ COMPLETED**

---

## Phase 10 — Admin panel — full operations dashboard

**Goal:** A separate React app for system administrators to manage everything — buses, routes, users, alerts — and view operational analytics.

**Auth:** Separate login using admin role JWT. All admin API routes protected by `requireRole('admin')` middleware.

**Admin dashboard (`pages/AdminDashboard.jsx`):**
- Top stat cards: Total bookings today, Revenue today (₹), Active buses, Gate entries today
- Live bus status table: each bus with current status, seats booked/total, last GPS ping time
- Recent alerts list
- Recent gate logs list

**Manage buses (`pages/ManageBuses.jsx`):**
- Table of all buses with columns: bus number, route, status, seats booked/total, last position
- Add new bus form: bus number, route, total seats
- Edit inline: change status (on-time / delayed / cancelled), change route
- Manual GPS override: set lat/lng for a bus directly (useful for testing)

**Manage routes (`pages/ManageRoutes.jsx`):**
- List of routes with their stop sequences
- Add route: name + pick stations in order + set distances between each
- Edit stop order by drag or up/down arrows
- Set schedule: first bus time, last bus time, frequency in minutes

**Manage stations (`pages/ManageStations.jsx`):**
- Table of stations: name, code, lat, lng, active status
- Add/edit station form with lat/lng input (or pick from map later)
- Toggle active/inactive

**Manage users (`pages/ManageUsers.jsx`):**
- Searchable table: name, mobile, card status, balance, total bookings
- Tap user row → view full profile, trip history, transaction ledger
- Manual top-up: admin can add balance to any user's wallet directly
- Unlink card from user

**Manage alerts (`pages/ManageAlerts.jsx`):**
- Create alert form: type, bus (optional), message, severity
- On submit: save to DB, emit `newAlert` via Socket.io to all connected clients (kiosk + passenger app both receive it)
- List of active alerts with "Mark resolved" button
- Resolved alerts archive

**Reports (`pages/Reports.jsx`):**
- Date range picker
- Bookings by route: bar chart (Recharts) — x-axis routes, y-axis booking count
- Revenue by day: line chart (Recharts) — x-axis dates, y-axis revenue
- Occupancy by hour: heatmap-style bar chart showing which hours are busiest
- All charts fed by aggregation pipeline endpoints on the server

**Gate logs (`pages/GateLogs.jsx`):**
- Filterable by station and date
- Table: booking ID, user name, station, entry time, payment method (card/QR)
- Export to CSV button

**Status: ✅ COMPLETED**

---

## Full folder structure

```
brts-system/
│
├── server/
│   ├── config/
│   │   ├── db.js
│   │   └── constants.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Station.js
│   │   ├── Route.js
│   │   ├── Bus.js
│   │   ├── Booking.js
│   │   ├── Transaction.js
│   │   ├── GateLog.js
│   │   └── Alert.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── bus.routes.js
│   │   ├── booking.routes.js
│   │   ├── wallet.routes.js
│   │   ├── station.routes.js
│   │   ├── route.routes.js
│   │   ├── alert.routes.js
│   │   └── admin.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── bus.controller.js
│   │   ├── booking.controller.js
│   │   ├── wallet.controller.js
│   │   ├── station.controller.js
│   │   ├── alert.controller.js
│   │   └── admin.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── errorHandler.js
│   │   └── rateLimiter.js
│   ├── services/
│   │   ├── fareEngine.js
│   │   ├── etaEngine.js
│   │   ├── qrService.js
│   │   ├── busSimulator.js
│   │   ├── weatherService.js
│   │   └── socketService.js
│   ├── utils/
│   │   ├── haversine.js
│   │   ├── generateToken.js
│   │   └── paginate.js
│   ├── scripts/
│   │   └── seed.js
│   ├── socket/
│   │   └── index.js
│   ├── .env
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── kiosk/
│   ├── src/
│   │   ├── components/
│   │   │   ├── StepWelcome.jsx
│   │   │   ├── StepTapCard.jsx
│   │   │   ├── StepUserConfirm.jsx
│   │   │   ├── StepDestination.jsx
│   │   │   ├── StepBusResults.jsx
│   │   │   ├── StepConfirm.jsx
│   │   │   ├── StepSuccess.jsx
│   │   │   ├── StepMobileEntry.jsx
│   │   │   ├── StepNameEntry.jsx
│   │   │   ├── StepQRPayment.jsx
│   │   │   ├── GateAnimation.jsx
│   │   │   └── IdleTimeout.jsx
│   │   ├── context/
│   │   │   └── KioskContext.jsx
│   │   ├── hooks/
│   │   │   ├── useKiosk.js
│   │   │   └── useIdleTimer.js
│   │   ├── api/
│   │   │   └── kioskApi.js
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── vite.config.js
│   └── package.json
│
├── app/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Wallet.jsx
│   │   │   ├── TripHistory.jsx
│   │   │   ├── BusSchedule.jsx
│   │   │   ├── LiveTracking.jsx
│   │   │   ├── Alerts.jsx
│   │   │   ├── LinkCard.jsx
│   │   │   └── Profile.jsx
│   │   ├── components/
│   │   │   ├── BalanceCard.jsx
│   │   │   ├── TripCard.jsx
│   │   │   ├── BusMarker.jsx
│   │   │   ├── ETACard.jsx
│   │   │   ├── AlertBanner.jsx
│   │   │   ├── ScheduleTable.jsx
│   │   │   ├── TransactionRow.jsx
│   │   │   └── Navbar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   ├── useSocket.js
│   │   │   └── useWeather.js
│   │   ├── api/
│   │   │   ├── axiosInstance.js
│   │   │   ├── authApi.js
│   │   │   ├── walletApi.js
│   │   │   ├── busApi.js
│   │   │   ├── bookingApi.js
│   │   │   └── alertApi.js
│   │   ├── utils/
│   │   │   ├── formatters.js
│   │   │   └── haversine.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── vite.config.js
│   └── package.json
│
├── admin/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── AdminLogin.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── ManageBuses.jsx
│   │   │   ├── ManageRoutes.jsx
│   │   │   ├── ManageStations.jsx
│   │   │   ├── ManageUsers.jsx
│   │   │   ├── ManageAlerts.jsx
│   │   │   ├── GateLogs.jsx
│   │   │   └── Reports.jsx
│   │   ├── components/
│   │   │   ├── StatCard.jsx
│   │   │   ├── OccupancyChart.jsx
│   │   │   ├── RevenueChart.jsx
│   │   │   ├── DataTable.jsx
│   │   │   └── AdminSidebar.jsx
│   │   ├── api/
│   │   │   └── adminApi.js
│   │   ├── context/
│   │   │   └── AdminAuthContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env
│   ├── vite.config.js
│   └── package.json
│
├── roadmap/
│   └── phases.md
│
└── README.md
```
