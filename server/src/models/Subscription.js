const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kitchen: { type: mongoose.Schema.Types.ObjectId, ref: 'Kitchen', required: true, index: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
    planSnapshot: { name: String, cadence: String, durationDays: Number, mealsPerDay: Number, pricePerMeal: Number, discountPct: Number },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    mealSlot: { type: String, enum: ['lunch', 'dinner'], default: 'lunch' },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    status: { type: String, enum: ['active', 'paused', 'cancelled', 'completed'], default: 'active' },
    address: { line: String, lat: Number, lng: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
