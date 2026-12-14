const router = require('express').Router();
const { z } = require('zod');
const User = require('../models/User');
const { auth, sign } = require('../middleware/auth');
const { asyncH, validate, HttpError } = require('../utils/http');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(/^[0-9+\- ]{7,15}$/, 'Invalid phone').optional(),
  password: z.string().min(6).max(100),
  // Public sign-up creates customers only. Vendors / partners are onboarded by an admin (seeded in demo).
});

router.post('/register', validate(registerSchema), asyncH(async (req, res) => {
  if (await User.exists({ email: req.body.email.toLowerCase() })) throw new HttpError(409, 'Email already registered');
  const user = await User.create({ ...req.body, role: 'customer' });
  res.status(201).json({ token: sign(user), user });
}));

router.post('/login', validate(z.object({ email: z.string().trim().email(), password: z.string().min(1) })), asyncH(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(req.body.password))) throw new HttpError(401, 'Wrong email or password');
  res.json({ token: sign(user), user });
}));

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

router.patch('/me', auth, validate(z.object({
  name: z.string().trim().min(2).max(60).optional(),
  phone: z.string().trim().regex(/^[0-9+\- ]{7,15}$/).optional(),
  address: z.object({ label: z.string().max(30).optional(), line: z.string().max(200), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
})), asyncH(async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user });
}));

module.exports = router;
