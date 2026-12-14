const router = require('express').Router();
const { z } = require('zod');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const Kitchen = require('../models/Kitchen');
const { auth, role } = require('../middleware/auth');
const { asyncH, validate, HttpError } = require('../utils/http');
const { pricePlan } = require('../utils/pricing');
const { charge } = require('../utils/payments');
const { getIO } = require('../realtime');
const { addressSchema } = require('./orders');

router.use(auth);

router.post('/', role('customer'), validate(z.object({
  planId: z.string().regex(/^[a-f0-9]{24}$/),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealSlot: z.enum(['lunch', 'dinner']).default('lunch'),
  address: addressSchema,
  paymentMethod: z.enum(['cod', 'online']).default('cod'),
})), asyncH(async (req, res) => {
  const plan = await Plan.findOne({ _id: req.body.planId, active: true });
  if (!plan) throw new HttpError(404, 'Plan not found');
  const start = new Date(`${req.body.startDate}T00:00:00Z`);
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  if (start < today) throw new HttpError(400, 'Start date cannot be in the past');
  const end = new Date(start); end.setUTCDate(end.getUTCDate() + plan.durationDays - 1);
  const total = pricePlan(plan);
  const pay = await charge({ method: req.body.paymentMethod, amount: total });
  if (!pay.ok) throw new HttpError(402, pay.error);
  const sub = await Subscription.create({
    customer: req.user._id, kitchen: plan.kitchen, plan: plan._id,
    planSnapshot: plan.toObject(), startDate: start, endDate: end, mealSlot: req.body.mealSlot,
    total, paymentMethod: req.body.paymentMethod, paymentStatus: pay.status, address: req.body.address,
  });
  getIO()?.to(`kitchen:${plan.kitchen}`).emit('subscription:new', sub.toJSON());
  res.status(201).json({ subscription: await sub.populate('kitchen', 'name image') });
}));

router.get('/mine', role('customer'), asyncH(async (req, res) => {
  res.json({ subscriptions: await Subscription.find({ customer: req.user._id }).sort({ createdAt: -1 }).populate('kitchen', 'name image') });
}));

router.patch('/:id', role('customer'), validate(z.object({ status: z.enum(['active', 'paused', 'cancelled']) })), asyncH(async (req, res) => {
  const sub = await Subscription.findOne({ _id: req.params.id, customer: req.user._id });
  if (!sub) throw new HttpError(404, 'Subscription not found');
  if (['cancelled', 'completed'].includes(sub.status)) throw new HttpError(409, 'Subscription already ended');
  sub.status = req.body.status;
  await sub.save();
  res.json({ subscription: sub });
}));

router.get('/kitchen', role('vendor'), asyncH(async (req, res) => {
  const k = await Kitchen.findOne({ owner: req.user._id });
  if (!k) throw new HttpError(404, 'No kitchen linked');
  res.json({ subscriptions: await Subscription.find({ kitchen: k._id }).sort({ createdAt: -1 }).populate('customer', 'name phone') });
}));

module.exports = router;
