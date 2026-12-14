const mongoose = require('mongoose');

const kitchenSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    tagline: String,
    cuisine: [String],
    veg: { type: Boolean, default: true },
    image: String,
    rating: { type: Number, default: 4.5 },
    ratingCount: { type: Number, default: 0 },
    deliveryMins: { type: Number, default: 35 },
    address: { line: String, lat: Number, lng: Number },
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Kitchen', kitchenSchema);
