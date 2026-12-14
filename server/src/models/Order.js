const mongoose = require('mongoose');

const STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'delivered', 'rejected', 'cancelled'];

// Allowed transitions and who may make them.
const TRANSITIONS = {
  placed: { accepted: 'vendor', rejected: 'vendor', cancelled: 'customer' },
  accepted: { preparing: 'vendor' },
  preparing: { ready: 'vendor' },
  ready: { picked_up: 'delivery' },
  picked_up: { delivered: 'delivery' },
};

const orderSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kitchen: { type: mongoose.Schema.Types.ObjectId, ref: 'Kitchen', required: true, index: true },
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    items: [
      {
        menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
        name: String,
        price: Number,
        qty: Number,
        veg: Boolean,
      },
    ],
    pricing: { subtotal: Number, deliveryFee: Number, taxes: Number, total: Number },
    paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    status: { type: String, enum: STATUSES, default: 'placed', index: true },
    timeline: [{ status: String, at: Date }],
    address: { line: String, lat: Number, lng: Number },
    note: String,
    driverLocation: { lat: Number, lng: Number, at: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;
module.exports.TRANSITIONS = TRANSITIONS;
