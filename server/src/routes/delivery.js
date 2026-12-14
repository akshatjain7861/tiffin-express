const router = require('express').Router();
const { z } = require('zod');
const Order = require('../models/Order');
const { auth, role } = require('../middleware/auth');
const { asyncH, validate, HttpError } = require('../utils/http');
const { emitOrder, ORDER_POPULATE } = require('../realtime');

router.use(auth, role('delivery'));

router.get('/orders', asyncH(async (req, res) => {
  const q = { deliveryPartner: req.user._id };
  q.status = req.query.scope === 'past' ? 'delivered' : { $in: ['accepted', 'preparing', 'ready', 'picked_up'] };
  res.json({ orders: await Order.find(q).sort({ createdAt: -1 }).limit(50).populate(ORDER_POPULATE) });
}));

router.patch('/online', validate(z.object({ isOnline: z.boolean() })), asyncH(async (req, res) => {
  req.user.isOnline = req.body.isOnline;
  await req.user.save();
  res.json({ user: req.user });
}));

router.patch('/orders/:id/status', validate(z.object({ status: z.enum(['picked_up', 'delivered']) })), asyncH(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found');
  const allowed = Order.TRANSITIONS[order.status] || {};
  if (allowed[req.body.status] !== 'delivery') throw new HttpError(409, `Cannot move order from ${order.status} to ${req.body.status}`);
  order.status = req.body.status;
  order.timeline.push({ status: req.body.status, at: new Date() });
  if (req.body.status === 'delivered' && order.paymentMethod === 'cod') order.paymentStatus = 'paid';
  await order.save();
  await emitOrder(order);
  res.json({ order: await order.populate(ORDER_POPULATE) });
}));

module.exports = router;
