const mongoose = require('mongoose');

// A subscription plan offered by a kitchen.
// cadence 'daily'  -> one tiffin every day for durationDays (e.g. 30)
// cadence 'weekly' -> one tiffin every day for a 7-day week
const planSchema = new mongoose.Schema(
  {
    kitchen: { type: mongoose.Schema.Types.ObjectId, ref: 'Kitchen', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: String,
    cadence: { type: String, enum: ['daily', 'weekly'], required: true },
    durationDays: { type: Number, required: true, min: 1, max: 90 },
    mealsPerDay: { type: Number, default: 1, min: 1, max: 3 },
    pricePerMeal: { type: Number, required: true, min: 0 },
    discountPct: { type: Number, default: 0, min: 0, max: 50 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);
