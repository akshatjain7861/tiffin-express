const router = require('express').Router();
const Kitchen = require('../models/Kitchen');
const MenuItem = require('../models/MenuItem');
const Plan = require('../models/Plan');
const { asyncH, HttpError } = require('../utils/http');

router.get('/', asyncH(async (req, res) => {
  const q = {};
  if (req.query.veg === 'true') q.veg = true;
  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const rx = new RegExp(req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ name: rx }, { cuisine: rx }, { tagline: rx }];
  }
  const kitchens = await Kitchen.find(q).sort({ rating: -1 }).lean();
  const minPrices = await MenuItem.aggregate([{ $match: { available: true } }, { $group: { _id: '$kitchen', min: { $min: '$price' } } }]);
  const byId = Object.fromEntries(minPrices.map((m) => [String(m._id), m.min]));
  res.json({ kitchens: kitchens.map((k) => ({ ...k, startingPrice: byId[String(k._id)] ?? null })) });
}));

router.get('/:id', asyncH(async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) throw new HttpError(404, 'Kitchen not found');
  const kitchen = await Kitchen.findById(req.params.id).lean();
  if (!kitchen) throw new HttpError(404, 'Kitchen not found');
  const [menu, plans] = await Promise.all([
    MenuItem.find({ kitchen: kitchen._id }).sort({ category: 1, price: 1 }).lean(),
    Plan.find({ kitchen: kitchen._id, active: true }).sort({ durationDays: 1 }).lean(),
  ]);
  res.json({ kitchen, menu, plans });
}));

module.exports = router;
