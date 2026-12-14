const router = require('express').Router();
const { z } = require('zod');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Kitchen = require('../models/Kitchen');
const { auth, role } = require('../middleware/auth');
const { asyncH, validate, HttpError } = require('../utils/http');
const { priceOrder } = require('../utils/pricing');
const { charge } = require('../utils/payments');
const { emitOrder, canSeeOrder, ORDER_POPULATE } = require('../realtime');

const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Invalid id');
const addressSchema = z.object({ line: z.string().trim().min(3).max(200), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

const createSchema = z.object({
  kitchenId: objectId,
  items: z.array(z.object({ menuItemId: objectId, qty: z.number().int().min(1).max(20) })).min(1).max(30),
  address: addressSchema,
  paymentMethod: z.enum(['cod', 'online']).default('cod'),
  note: z.string().max(200).optional(),
});

const makeCode = () => 'TX' + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 4).toUpperCase();

router.use(auth);

router.post('/', role('customer'), validate(createSchema), asyncH(async (req, res) => {
  const { kitchenId, items, address, paymentMethod, note } = req.body;
  const kitchen = await Kitchen.findById(kitchenId);
  if (!kitchen) throw new HttpError(404, 'Kitchen not found');
  if (!kitchen.isOpen) throw new HttpError(409, 'This kitchen is closed right now');

  const ids = items.map((i) => i.menuItemId);
  const menu = await MenuItem.find({ _id: { $in: ids }, kitchen: kitchen._id, available: true });
  const byId = new Map(menu.map((m) => [String(m._id), m]));
  const lines = items.map((i) => {
    const m = byId.get(i.menuItemId);
    if (!m) throw new HttpError(400, 'One of the items is unavailable');
    return { menuItem: m._id, name: m.name, price: m.price, qty: i.qty, veg: m.veg };
  });
  const pricing = priceOrder(lines);
  const pay = await charge({ method: paymentMethod, amount: pricing.total });
  if (!pay.ok) throw new HttpError(402, pay.error);

  const order = await Order.create({
    code: makeCode(), customer: req.user._id, kitchen: kitchen._id, items: lines, pricing,
    paymentMethod, paymentStatus: pay.status, address, note,
    timeline: [{ status: 'placed', at: new Date() }],
  });
  await emitOrder(order, 'order:new');
  res.status(201).json({ order: await Order.findById(order._id).populate(ORDER_POPULATE) });
}));

router.get('/mine', role('customer'), asyncH(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 }).limit(50).populate(ORDER_POPULATE);
  res.json({ orders });
}));

router.get('/:id', asyncH(async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new HttpError(404, 'Order not found');
  const order = await Order.findById(req.params.id);
  if (!order || !(await canSeeOrder(req.user, order))) throw new HttpError(404, 'Order not found');
  res.json({ order: await order.populate(ORDER_POPULATE) });
}));

router.post('/:id/cancel', role('customer'), asyncH(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.status !== 'placed') throw new HttpError(409, 'Order can only be cancelled before the kitchen accepts it');
  order.status = 'cancelled';
  order.timeline.push({ status: 'cancelled', at: new Date() });
  await order.save();
  await emitOrder(order);
  res.json({ order: await order.populate(ORDER_POPULATE) });
}));

module.exports = router;
module.exports.addressSchema = addressSchema;
