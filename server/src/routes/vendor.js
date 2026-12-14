const router = require('express').Router();
const { z } = require('zod');
const Kitchen = require('../models/Kitchen');
const MenuItem = require('../models/MenuItem');
const Plan = require('../models/Plan');
const Order = require('../models/Order');
const User = require('../models/User');
const { auth, role } = require('../middleware/auth');
const { asyncH, validate, HttpError } = require('../utils/http');
const { emitOrder, ORDER_POPULATE } = require('../realtime');

router.use(auth, role('vendor'));
router.use(asyncH(async (req, _res, next) => {
  req.kitchen = await Kitchen.findOne({ owner: req.user._id });
  if (!req.kitchen) throw new HttpError(404, 'No kitchen linked to this account');
  next();
}));

router.get('/kitchen', (req, res) => res.json({ kitchen: req.kitchen }));
router.patch('/kitchen', validate(z.object({
  isOpen: z.boolean().optional(),
  tagline: z.string().max(120).optional(),
  deliveryMins: z.number().int().min(10).max(120).optional(),
})), asyncH(async (req, res) => {
  Object.assign(req.kitchen, req.body);
  await req.kitchen.save();
  res.json({ kitchen: req.kitchen });
}));

// ---- Menu ----
const itemSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().max(300).optional(),
  price: z.number().min(1).max(5000),
  veg: z.boolean().default(true),
  category: z.string().trim().min(2).max(30).default('Thali'),
  image: z.string().url().optional(),
  available: z.boolean().default(true),
});
router.get('/menu', asyncH(async (req, res) => res.json({ menu: await MenuItem.find({ kitchen: req.kitchen._id }).sort({ category: 1, name: 1 }) })));
router.post('/menu', validate(itemSchema), asyncH(async (req, res) => {
  res.status(201).json({ item: await MenuItem.create({ ...req.body, kitchen: req.kitchen._id }) });
}));
router.patch('/menu/:id', validate(itemSchema.partial()), asyncH(async (req, res) => {
  const item = await MenuItem.findOneAndUpdate({ _id: req.params.id, kitchen: req.kitchen._id }, req.body, { returnDocument: 'after', runValidators: true });
  if (!item) throw new HttpError(404, 'Item not found');
  res.json({ item });
}));
router.delete('/menu/:id', asyncH(async (req, res) => {
  const r = await MenuItem.deleteOne({ _id: req.params.id, kitchen: req.kitchen._id });
  if (!r.deletedCount) throw new HttpError(404, 'Item not found');
  res.status(204).end();
}));

// ---- Plans ----
const planSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().max(300).optional(),
  cadence: z.enum(['daily', 'weekly']),
  durationDays: z.number().int().min(1).max(90),
  mealsPerDay: z.number().int().min(1).max(3).default(1),
  pricePerMeal: z.number().min(1).max(2000),
  discountPct: z.number().min(0).max(50).default(0),
  active: z.boolean().default(true),
});
router.get('/plans', asyncH(async (req, res) => res.json({ plans: await Plan.find({ kitchen: req.kitchen._id }).sort({ durationDays: 1 }) })));
router.post('/plans', validate(planSchema), asyncH(async (req, res) => {
  res.status(201).json({ plan: await Plan.create({ ...req.body, kitchen: req.kitchen._id }) });
}));
router.patch('/plans/:id', validate(planSchema.partial()), asyncH(async (req, res) => {
  const plan = await Plan.findOneAndUpdate({ _id: req.params.id, kitchen: req.kitchen._id }, req.body, { returnDocument: 'after', runValidators: true });
  if (!plan) throw new HttpError(404, 'Plan not found');
  res.json({ plan });
}));

// ---- Orders ----
router.get('/orders', asyncH(async (req, res) => {
  const q = { kitchen: req.kitchen._id };
  if (req.query.scope === 'active') q.status = { $in: ['placed', 'accepted', 'preparing', 'ready', 'picked_up'] };
  if (req.query.scope === 'past') q.status = { $in: ['delivered', 'rejected', 'cancelled'] };
  res.json({ orders: await Order.find(q).sort({ createdAt: -1 }).limit(100).populate(ORDER_POPULATE) });
}));

// Pick the online delivery partner with the fewest active deliveries (falls back to any partner).
async function pickPartner() {
  const partners = await User.find({ role: 'delivery' }).select('_id isOnline');
  if (!partners.length) return null;
  const loads = await Order.aggregate([
    { $match: { status: { $in: ['accepted', 'preparing', 'ready', 'picked_up'] }, deliveryPartner: { $ne: null } } },
    { $group: { _id: '$deliveryPartner', n: { $sum: 1 } } },
  ]);
  const load = Object.fromEntries(loads.map((l) => [String(l._id), l.n]));
  partners.sort((a, b) => (b.isOnline - a.isOnline) || ((load[a._id] || 0) - (load[b._id] || 0)));
  return partners[0]._id;
}

router.patch('/orders/:id/status', validate(z.object({ status: z.enum(['accepted', 'rejected', 'preparing', 'ready']) })), asyncH(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, kitchen: req.kitchen._id });
  if (!order) throw new HttpError(404, 'Order not found');
  const allowed = Order.TRANSITIONS[order.status] || {};
  if (allowed[req.body.status] !== 'vendor') throw new HttpError(409, `Cannot move order from ${order.status} to ${req.body.status}`);
  order.status = req.body.status;
  order.timeline.push({ status: req.body.status, at: new Date() });
  if (req.body.status === 'accepted' && !order.deliveryPartner) order.deliveryPartner = await pickPartner();
  await order.save();
  await emitOrder(order);
  res.json({ order: await order.populate(ORDER_POPULATE) });
}));

router.get('/stats', asyncH(async (req, res) => {
  const since = new Date(); since.setHours(0, 0, 0, 0);
  const [today] = await Order.aggregate([
    { $match: { kitchen: req.kitchen._id, createdAt: { $gte: since }, status: { $nin: ['rejected', 'cancelled'] } } },
    { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$pricing.total' } } },
  ]);
  const pending = await Order.countDocuments({ kitchen: req.kitchen._id, status: 'placed' });
  res.json({ ordersToday: today?.orders || 0, revenueToday: Math.round(today?.revenue || 0), pending });
}));

module.exports = router;
