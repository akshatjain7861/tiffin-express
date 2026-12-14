// Payment stub. Cash on delivery is the only real flow today.
// Swap `charge` for Razorpay/Stripe later without touching the order routes.
async function charge({ method, amount }) {
  if (method === 'cod') return { ok: true, status: 'pending', ref: null };
  if (process.env.PAYMENTS_STUB === 'true') return { ok: true, status: 'paid', ref: `stub_${Date.now()}` };
  return { ok: false, error: 'Online payments are not enabled yet' };
}
module.exports = { charge };
