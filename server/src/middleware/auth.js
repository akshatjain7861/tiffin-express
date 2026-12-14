const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { HttpError, asyncH } = require('../utils/http');

const sign = (user) => jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const auth = asyncH(async (req, _res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) throw new HttpError(401, 'Login required');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Session expired, please log in again');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'User not found');
  req.user = user;
  next();
});

const role = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You do not have access to this'));

module.exports = { auth, role, sign };
