# Tiffin Express 🍱

A full-stack **home-cooked tiffin subscription & delivery app**: customers order or subscribe to daily/weekly meal plans from home kitchens, kitchens manage menus and orders, and delivery partners share their **live GPS location** so customers can track their food on a map in real time.

Built with **React Native (Expo, TypeScript)**, **Node.js + Express**, **MongoDB (Mongoose)** and **Socket.IO**. Maps use only free and open-source services: **OpenStreetMap** tiles, **OSRM** routing and **Nominatim** geocoding. No Google Maps API key is needed.

## Screenshots

| Login (3 demo roles) | Home | Kitchen menu | Subscription plans |
|---|---|---|---|
| ![](docs/screenshots/01-login.jpg) | ![](docs/screenshots/02-home.jpg) | ![](docs/screenshots/03-kitchen-menu.jpg) | ![](docs/screenshots/04-plans.jpg) |

| Checkout (COD) | Tracking: placed | Kitchen dashboard | Rider: assigned |
|---|---|---|---|
| ![](docs/screenshots/05-checkout.jpg) | ![](docs/screenshots/06-track-placed.jpg) | ![](docs/screenshots/07-kitchen-orders.jpg) | ![](docs/screenshots/08-rider-deliveries.jpg) |

| Rider: live location | Customer: live rider on map | Delivered |
|---|---|---|
| ![](docs/screenshots/09-rider-delivery.jpg) | ![](docs/screenshots/10-track-live.jpg) | ![](docs/screenshots/11-delivered.jpg) |

## Features

**Customer**
- Browse kitchens with search, a veg-only filter, ratings, delivery time and starting price
- Menu grouped by category, with veg/non-veg markers, sold-out state and a cart stepper (one kitchen per cart)
- Subscribe to **daily (monthly) or weekly plans**: pick a start date and a lunch/dinner slot; pause or resume later
- Checkout with **cash on delivery**. The payment layer is a stub (`server/src/utils/payments.js`), ready for Razorpay or Stripe.
- Delivery address from GPS (reverse geocoding) or address search (Nominatim)
- Order history plus **live tracking**: status timeline, OSRM route line, the rider's moving marker and distance away

**Kitchen (vendor)**
- Dashboard with today's orders, revenue and new-order count; open/closed toggle
- New orders arrive instantly (Socket.IO); move them through Accept / Reject → Cooking → Ready
- Manage the menu (add dishes, toggle availability) and subscription plans; see subscribers

**Delivery partner**
- Online/offline toggle; assigned deliveries with pickup and drop
- **Share live GPS** (`expo-location`), or **Demo ride**, which simulates driving the route for testing
- Mark picked up / delivered (COD is marked paid on delivery)

**Backend quality**
- JWT auth with roles. Public sign-up always creates a *customer*; vendors and riders are seeded or onboarded.
- **zod** validation on every write route, with readable error details
- **Server-side pricing**: item prices, delivery fee (₹25, free above ₹299) and 5% GST are calculated from the DB. Client-sent prices are ignored.
- A strict order **state machine**: each transition is allowed only for the right role, and an access check is made on every order read
- Rate-limited auth routes, helmet, a JSON body size limit, and a central error handler
- OSM usage-policy friendly: a server proxy with a `User-Agent` header, 24h in-memory cache, Nominatim calls queued to ≤1 request/sec, routes rounded to about 100 m so a moving rider reuses cached routes, and the client debounces search

## Architecture

```
mobile/ (Expo RN + TS)                         server/ (Express + Socket.IO)
┌─────────────────────────┐   REST /api/*    ┌──────────────────────────────┐
│ Customer / Kitchen /    │ ───────────────▶ │ auth · kitchens · orders     │──▶ MongoDB
│ Rider tab navigators    │                  │ subscriptions · vendor ·     │    (Mongoose)
│ Leaflet + OSM map       │ ◀─── Socket.IO ─▶│ delivery · geo (OSM proxy)   │
│ (WebView / iframe)      │  order:new       └──────────────┬───────────────┘
└─────────────────────────┘  order:updated                  │ cached, rate-limited
                             order:location                 ▼
                             delivery:location      Nominatim · OSRM (OpenStreetMap)
```

**Real-time rooms**: every socket joins `user:<id>`; vendors also join `kitchen:<id>`; customers join `order:<id>` (after an access check) on the tracking screen. A rider emits `delivery:location`; the server validates it, broadcasts it to the rooms of that rider's active orders, and saves it at most every 2s.

**Order flow**: `placed → accepted (rider auto-assigned) → preparing → ready → picked_up → delivered` (or `rejected` / `cancelled`).

## Setup

Requirements: Node 20+, and MongoDB (Atlas or local).

### 1. Backend
```bash
cd server
npm install
cp .env.example .env        # set MONGODB_URI (Atlas string) and a long random JWT_SECRET
npm run seed                # demo kitchens, menus, plans and users
npm run dev                 # http://localhost:4000
```
No MongoDB handy? `npm run dev:memory` starts the API on a throwaway in-memory MongoDB, already seeded. On Windows this needs the Microsoft Visual C++ Redistributable.

### 2. Tests
```bash
cd server
npm test
```
`tests/flow.test.js` runs on an in-memory MongoDB, or on `MONGODB_TEST_URI` if set (that DB gets wiped). It covers auth and roles, validation, server-side pricing (tampered prices are ignored), cross-kitchen items, the whole order lifecycle with Socket.IO events (the customer receives status updates and the rider's live location), order privacy, subscriptions and menu management.

### 3. Mobile app
```bash
cd mobile
npm install
cp .env.example .env        # EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:4000 for a real phone
npx expo start              # scan with Expo Go, or press w for web
```
The Android emulator reaches your PC at `http://10.0.2.2:4000` (the default when `.env` isn't set).

## Demo logins
Password for all: **`demo1234`**. The login screen also has one-tap demo buttons.

| Role | Email |
|---|---|
| Customer | `customer@tiffin.dev` |
| Kitchen (Maa Ki Rasoi) | `vendor@tiffin.dev` |
| Kitchen (Coastal Dabba Co.) | `vendor2@tiffin.dev` |
| Kitchen (Green Leaf Tiffins) | `vendor3@tiffin.dev` |
| Delivery partner | `rider@tiffin.dev` |

**Try the live flow:** log in as the customer on one device (or browser tab) and place an order. On another, log in as `vendor@tiffin.dev` → Accept → Start cooking → Mark ready. Then log in as the rider → open the delivery → Picked up → **Demo ride** (or Share GPS). The customer's tracking screen updates live.

## Project structure
```
server/src
  models/      User, Kitchen, MenuItem, Plan, Subscription, Order (+ state machine)
  routes/      auth, kitchens, orders, subscriptions, vendor, delivery, geo
  realtime.js  Socket.IO auth, rooms, location relay
  utils/       pricing, payments (stub), validation helpers
  seed.js
mobile/src
  screens/     customer/, vendor/, delivery/, Login, Profile
  components/  ui kit, OSMMap (native WebView + web iframe), AddressPicker
  lib/         api, socket, geo (OSRM/Nominatim via server), locationShare
  context/     Auth, Cart
```

## Credits
Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors · Routing by [OSRM](https://project-osrm.org/) · Geocoding by [Nominatim](https://nominatim.org/) · Food photos from [Unsplash](https://unsplash.com/). For production, run your own OSRM/Nominatim or use a paid OSM-based provider, as the public servers are for light use only.

## License
MIT
