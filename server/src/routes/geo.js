// Thin proxy to OpenStreetMap services (Nominatim + OSRM).
// - Sends an identifying User-Agent as both usage policies ask.
// - Caches answers in memory so repeated lookups never hit the public servers again.
// - Queues Nominatim calls to at most 1 request/second (its published limit).
const router = require('express').Router();
const config = require('../config');
const { auth } = require('../middleware/auth');
const { asyncH, HttpError } = require('../utils/http');

const cache = new Map();
const MAX = 500;
const TTL = 1000 * 60 * 60 * 24;
const getC = (k) => { const v = cache.get(k); if (v && Date.now() - v.t < TTL) return v.d; cache.delete(k); return undefined; };
const setC = (k, d) => { if (cache.size >= MAX) cache.delete(cache.keys().next().value); cache.set(k, { t: Date.now(), d }); };

let chain = Promise.resolve();
let last = 0;
const nominatimSlot = () => (chain = chain.then(async () => {
  const wait = Math.max(0, last + 1100 - Date.now());
  if (wait) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
}));

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': config.osmUserAgent, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new HttpError(502, 'Map service unavailable');
  return r.json();
}

const num = (v, lim) => { const n = Number(v); if (!Number.isFinite(n) || Math.abs(n) > lim) throw new HttpError(400, 'Bad coordinates'); return Math.round(n * 1e5) / 1e5; };

router.use(auth);

router.get('/search', asyncH(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  if (q.length < 3) return res.json({ results: [] });
  const key = `s:${q.toLowerCase()}`;
  let data = getC(key);
  if (!data) {
    await nominatimSlot();
    const raw = await getJson(`${config.nominatimUrl}/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`);
    data = raw.map((p) => ({ line: p.display_name, lat: Number(p.lat), lng: Number(p.lon) }));
    setC(key, data);
  }
  res.json({ results: data });
}));

router.get('/reverse', asyncH(async (req, res) => {
  const lat = num(req.query.lat, 90); const lng = num(req.query.lng, 180);
  const key = `r:${lat.toFixed(4)},${lng.toFixed(4)}`;
  let data = getC(key);
  if (!data) {
    await nominatimSlot();
    const p = await getJson(`${config.nominatimUrl}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
    data = { line: p.display_name || `${lat}, ${lng}`, lat, lng };
    setC(key, data);
  }
  res.json(data);
}));

router.get('/route', asyncH(async (req, res) => {
  const pts = ['fromLat', 'fromLng', 'toLat', 'toLng'].map((k, i) => num(req.query[k], i % 2 ? 180 : 90));
  // Round to ~100m so a moving driver reuses cached routes.
  const r3 = pts.map((n) => n.toFixed(3));
  const key = `o:${r3.join(',')}`;
  let data = getC(key);
  if (!data) {
    const raw = await getJson(`${config.osrmUrl}/route/v1/driving/${r3[1]},${r3[0]};${r3[3]},${r3[2]}?overview=simplified&geometries=geojson`);
    const route = raw.routes?.[0];
    data = route
      ? { coords: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]), distanceM: route.distance, durationS: route.duration }
      : { coords: [], distanceM: null, durationS: null };
    setC(key, data);
  }
  res.json(data);
}));

module.exports = router;
