process.env.NODE_ENV = 'test';
// Keep the mongod binary in a short path (Windows MAX_PATH issues inside deep node_modules).
process.env.MONGOMS_DOWNLOAD_DIR ||= require('path').join(require('os').homedir(), '.cache', 'mms');
const { describe, test, before: beforeAll, after: afterAll } = require('node:test');
const { expect } = require('expect');
const http = require('http');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ioc } = require('socket.io-client');

let mongo, server, url, app, seed;
const tokens = {};

beforeAll(async () => {
  // Uses MONGODB_TEST_URI (a throwaway DB: it is wiped) or an in-memory MongoDB.
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) { mongo = await MongoMemoryServer.create(); uri = mongo.getUri(); }
  process.env.MONGODB_URI = uri;
  app = require('../src/app');
  ({ seed } = require('../src/seed'));
  await mongoose.connect(uri);
  await mongoose.connection.db.dropDatabase();
  await seed({ connect: false });
  server = http.createServer(app);
  require('../src/realtime').init(server);
  await new Promise((r) => server.listen(0, r));
  url = `http://127.0.0.1:${server.address().port}`;
  for (const [role, email] of [['customer', 'customer@tiffin.dev'], ['vendor', 'vendor@tiffin.dev'], ['delivery', 'rider@tiffin.dev']]) {
    const r = await request(app).post('/api/auth/login').send({ email, password: 'demo1234' });
    expect(r.status).toBe(200);
    tokens[role] = r.body.token;
  }
});

afterAll(async () => {
  server?.close();
  await mongoose.connection.db?.dropDatabase();
  await mongoose.disconnect();
  await mongo?.stop();
});

const as = (role) => ({ Authorization: `Bearer ${tokens[role]}` });
const connect = (role) => new Promise((resolve, reject) => {
  const s = ioc(url, { auth: { token: tokens[role] }, transports: ['websocket'] });
  s.on('connect', () => resolve(s));
  s.on('connect_error', reject);
});
const once = (s, ev) => new Promise((r) => s.once(ev, r));
const ADDRESS = { line: 'Koramangala 4th Block', lat: 12.9339, lng: 77.6305 };

describe('auth', () => {
  test('rejects bad login and bad register payload', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'customer@tiffin.dev', password: 'nope' })).status).toBe(401);
    const r = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '1' });
    expect(r.status).toBe(400);
    expect(r.body.details.length).toBeGreaterThan(0);
  });
  test('public register always creates a customer', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'New User', email: 'new@x.com', password: 'secret12', role: 'vendor' });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe('customer');
    expect(r.body.user.password).toBeUndefined();
  });
  test('roles are enforced', async () => {
    expect((await request(app).get('/api/vendor/orders').set(as('customer'))).status).toBe(403);
    expect((await request(app).get('/api/orders/mine')).status).toBe(401);
  });
});

describe('order lifecycle with realtime updates', () => {
  let kitchen, menu, order;

  test('customer browses kitchens and menu', async () => {
    const list = await request(app).get('/api/kitchens');
    expect(list.body.kitchens.length).toBe(3);
    kitchen = list.body.kitchens.find((k) => k.name === 'Maa Ki Rasoi');
    expect(kitchen.startingPrice).toBe(40);
    const detail = await request(app).get(`/api/kitchens/${kitchen._id}`);
    menu = detail.body.menu;
    expect(menu.length).toBe(5);
    expect(detail.body.plans.length).toBe(3);
  });

  test('server computes the price and ignores client prices', async () => {
    const thali = menu.find((m) => m.name === 'Classic Veg Thali');
    const sweet = menu.find((m) => m.name.startsWith('Gulab'));
    const vendorSocket = await connect('vendor');
    const gotNew = once(vendorSocket, 'order:new');
    const r = await request(app).post('/api/orders').set(as('customer')).send({
      kitchenId: kitchen._id, address: ADDRESS, paymentMethod: 'cod',
      items: [{ menuItemId: thali._id, qty: 2, price: 1 }, { menuItemId: sweet._id, qty: 1 }],
      pricing: { total: 1 },
    });
    expect(r.status).toBe(201);
    order = r.body.order;
    // 2*120 + 40 = 280 -> fee 25, tax 14 => 319
    expect(order.pricing).toEqual({ subtotal: 280, deliveryFee: 25, taxes: 14, total: 319 });
    expect((await gotNew).code).toBe(order.code);
    vendorSocket.close();
  });

  test('rejects items from another kitchen', async () => {
    const other = (await request(app).get('/api/kitchens')).body.kitchens.find((k) => k.name !== 'Maa Ki Rasoi');
    const r = await request(app).post('/api/orders').set(as('customer')).send({ kitchenId: other._id, address: ADDRESS, items: [{ menuItemId: menu[0]._id, qty: 1 }] });
    expect(r.status).toBe(400);
  });

  test('kitchen accepts -> partner assigned -> customer sees status + live location', async () => {
    const customer = await connect('customer');
    const join = await new Promise((r) => customer.emit('order:join', order._id, r));
    expect(join.ok).toBe(true);

    // Rider cannot skip ahead
    expect((await request(app).patch(`/api/delivery/orders/${order._id}/status`).set(as('delivery')).send({ status: 'delivered' })).status).toBe(404);

    let upd = once(customer, 'order:updated');
    const acc = await request(app).patch(`/api/vendor/orders/${order._id}/status`).set(as('vendor')).send({ status: 'accepted' });
    expect(acc.status).toBe(200);
    expect(acc.body.order.deliveryPartner.name).toBe('Imran Khan');
    expect((await upd).status).toBe('accepted');

    // Invalid jump
    expect((await request(app).patch(`/api/vendor/orders/${order._id}/status`).set(as('vendor')).send({ status: 'ready' })).status).toBe(409);
    await request(app).patch(`/api/vendor/orders/${order._id}/status`).set(as('vendor')).send({ status: 'preparing' });
    await request(app).patch(`/api/vendor/orders/${order._id}/status`).set(as('vendor')).send({ status: 'ready' });

    const rider = await connect('delivery');
    const assigned = await request(app).get('/api/delivery/orders').set(as('delivery'));
    expect(assigned.body.orders.map((o) => o._id)).toContain(order._id);

    upd = once(customer, 'order:updated');
    await request(app).patch(`/api/delivery/orders/${order._id}/status`).set(as('delivery')).send({ status: 'picked_up' });
    expect((await upd).status).toBe('picked_up');

    const loc = once(customer, 'order:location');
    const ack = await new Promise((r) => rider.emit('delivery:location', { lat: 12.934, lng: 77.627 }, r));
    expect(ack).toEqual({ ok: true, orders: 1 });
    expect(await loc).toMatchObject({ orderId: order._id, lat: 12.934, lng: 77.627 });

    upd = once(customer, 'order:updated');
    const done = await request(app).patch(`/api/delivery/orders/${order._id}/status`).set(as('delivery')).send({ status: 'delivered' });
    expect(done.body.order.paymentStatus).toBe('paid');
    expect((await upd).status).toBe('delivered');

    const mine = await request(app).get('/api/orders/mine').set(as('customer'));
    expect(mine.body.orders[0].status).toBe('delivered');
    customer.close(); rider.close();
  });

  test('other customers cannot read the order', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'new@x.com', password: 'secret12' });
    expect((await request(app).get(`/api/orders/${order._id}`).set({ Authorization: `Bearer ${r.body.token}` })).status).toBe(404);
  });
});

describe('subscriptions', () => {
  test('subscribe to a plan with server-side total', async () => {
    const k = (await request(app).get('/api/kitchens')).body.kitchens.find((x) => x.name === 'Maa Ki Rasoi');
    const plan = (await request(app).get(`/api/kitchens/${k._id}`)).body.plans.find((p) => p.name === 'Monthly Daily Tiffin');
    const start = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const r = await request(app).post('/api/subscriptions').set(as('customer')).send({ planId: plan._id, startDate: start, address: ADDRESS, total: 1 });
    expect(r.status).toBe(201);
    expect(r.body.subscription.total).toBe(2772); // 105*30*0.88
    const v = await request(app).get('/api/subscriptions/kitchen').set(as('vendor'));
    expect(v.body.subscriptions.length).toBe(1);
    expect((await request(app).post('/api/subscriptions').set(as('customer')).send({ planId: plan._id, startDate: '2020-01-01', address: ADDRESS })).status).toBe(400);
  });

  test('vendor manages menu', async () => {
    const c = await request(app).post('/api/vendor/menu').set(as('vendor')).send({ name: 'Kadhi Chawal', price: 95 });
    expect(c.status).toBe(201);
    expect((await request(app).post('/api/vendor/menu').set(as('vendor')).send({ name: 'X', price: -5 })).status).toBe(400);
    expect((await request(app).patch(`/api/vendor/menu/${c.body.item._id}`).set(as('vendor')).send({ available: false })).body.item.available).toBe(false);
  });
});
