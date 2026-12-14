// All money is calculated on the server; client-sent prices are ignored.
const DELIVERY_FEE = 25;
const FREE_DELIVERY_ABOVE = 299;
const TAX_RATE = 0.05;

const round2 = (n) => Math.round(n * 100) / 100;

function priceOrder(lines) {
  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.qty, 0));
  const deliveryFee = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const taxes = round2(subtotal * TAX_RATE);
  return { subtotal, deliveryFee, taxes, total: round2(subtotal + deliveryFee + taxes) };
}

function pricePlan(plan) {
  const gross = plan.pricePerMeal * plan.mealsPerDay * plan.durationDays;
  return round2(gross * (1 - (plan.discountPct || 0) / 100));
}

module.exports = { priceOrder, pricePlan, DELIVERY_FEE, FREE_DELIVERY_ABOVE, TAX_RATE };
