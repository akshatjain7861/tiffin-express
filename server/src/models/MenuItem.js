const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    kitchen: { type: mongoose.Schema.Types.ObjectId, ref: 'Kitchen', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    veg: { type: Boolean, default: true },
    category: { type: String, default: 'Thali' },
    image: String,
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);
