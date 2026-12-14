const jwt = require('jsonwebtoken');
const config = require('./config');
const User = require('./models/User');
const Kitchen = require('./models/Kitchen');
const Order = require('./models/Order');

let io = null;

const ORDER_POPULATE = [
  { path: 'kitchen', select: 'name image address' },
  { path: 'deliveryPartner', select: 'name phone lastLocation' },
  { path: 'customer', select: 'name phone' },
];

// Send an order update to everyone who should see it.
async function emitOrder(order, event = 'order:updated') {
  if (!io) return;
  const o = await Order.findById(order._id).populate(ORDER_POPULATE);
  if (!o) return;
  const rooms = [`user:${o.customer._id}`, `kitchen:${o.kitchen._id}`, `order:${o._id}`];
  if (o.deliveryPartner) rooms.push(`user:${o.deliveryPartner._id}`);
  io.to(rooms).emit(event, o.toJSON());
}

async function canSeeOrder(user, order) {
  if (String(order.customer) === String(user._id)) return true;
  if (order.deliveryPartner && String(order.deliveryPartner) === String(user._id)) return true;
  if (user.role === 'vendor') {
    const k = await Kitchen.findOne({ owner: user._id }).select('_id');
    return k && String(k._id) === String(order.kitchen);
  }
  return false;
}

function init(server) {
  const { Server } = require('socket.io');
  io = new Server(server, { cors: { origin: config.corsOrigin } });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const p = jwt.verify(token, config.jwtSecret);
      const user = await User.findById(p.sub);
      if (!user) return next(new Error('unauthorized'));
      socket.user = user;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    socket.join(`user:${user._id}`);
    if (user.role === 'vendor') {
      const k = await Kitchen.findOne({ owner: user._id }).select('_id');
      if (k) socket.join(`kitchen:${k._id}`);
    }

    socket.on('order:join', async (orderId, ack) => {
      try {
        const order = await Order.findById(orderId).select('customer kitchen deliveryPartner driverLocation');
        if (!order || !(await canSeeOrder(user, order))) return ack?.({ ok: false });
        socket.join(`order:${order._id}`);
        ack?.({ ok: true, driverLocation: order.driverLocation || null });
      } catch {
        ack?.({ ok: false });
      }
    });
    socket.on('order:leave', (orderId) => socket.leave(`order:${orderId}`));

    // Delivery partner shares GPS. Throttled server-side to one write per 2s per socket.
    let lastWrite = 0;
    socket.on('delivery:location', async (msg, ack) => {
      if (user.role !== 'delivery') return ack?.({ ok: false, error: 'forbidden' });
      const lat = Number(msg?.lat);
      const lng = Number(msg?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return ack?.({ ok: false, error: 'bad coordinates' });
      }
      const at = new Date();
      const now = Date.now();
      const active = await Order.find({ deliveryPartner: user._id, status: { $in: ['ready', 'picked_up'] } }).select('_id');
      for (const o of active) io.to(`order:${o._id}`).emit('order:location', { orderId: String(o._id), lat, lng, at });
      if (now - lastWrite > 2000) {
        lastWrite = now;
        await User.updateOne({ _id: user._id }, { lastLocation: { lat, lng, at }, isOnline: true });
        await Order.updateMany({ _id: { $in: active.map((o) => o._id) } }, { driverLocation: { lat, lng, at } });
      }
      ack?.({ ok: true, orders: active.length });
    });
  });
  return io;
}

module.exports = { init, emitOrder, canSeeOrder, ORDER_POPULATE, getIO: () => io };
