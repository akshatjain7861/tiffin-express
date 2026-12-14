// Seeds demo kitchens, menus, plans and one user per role. Safe to re-run: it wipes the demo data first.
const mongoose = require('mongoose');
const config = require('./config');
const User = require('./models/User');
const Kitchen = require('./models/Kitchen');
const MenuItem = require('./models/MenuItem');
const Plan = require('./models/Plan');
const Order = require('./models/Order');
const Subscription = require('./models/Subscription');

const PASSWORD = 'demo1234';
const img = (id) => `https://images.unsplash.com/${id}?w=800&q=70&auto=format&fit=crop`;

// Around Koramangala / HSR Layout, Bengaluru
const KITCHENS = [
  {
    owner: { name: 'Sunita Sharma', email: 'vendor@tiffin.dev' },
    kitchen: { name: 'Maa Ki Rasoi', tagline: 'Ghar jaisa khana, roz taaza', cuisine: ['North Indian', 'Thali'], veg: true, rating: 4.7, ratingCount: 1240, deliveryMins: 30, image: img('photo-1546833999-b9f581a1996d'), address: { line: '5th Block, Koramangala, Bengaluru', lat: 12.9352, lng: 77.6245 } },
    menu: [
      ['Classic Veg Thali', '3 roti, dal, sabzi, rice, salad, pickle', 120, true, 'Thali', 'photo-1585937421612-70a008356fbe'],
      ['Rajma Chawal Bowl', 'Slow-cooked rajma over jeera rice', 99, true, 'Bowls', 'photo-1596797038530-2c107229654b'],
      ['Paneer Special Thali', 'Paneer butter masala, dal makhani, 4 roti, rice, sweet', 169, true, 'Thali', 'photo-1567188040759-fb8a883dc6d8'],
      ['Aloo Paratha (2)', 'With curd and pickle', 79, true, 'Breakfast', 'photo-1606491956689-2ea866880c84'],
      ['Gulab Jamun (2)', 'Soft, warm and syrupy', 40, true, 'Desserts', 'photo-1601303516534-bf2e2c79bd13'],
    ],
    plans: [
      ['Weekly Lunch Box', 'Veg thali every day for 7 days', 'weekly', 7, 1, 110, 5],
      ['Monthly Daily Tiffin', 'Lunch every day for 30 days', 'daily', 30, 1, 105, 12],
      ['Monthly Lunch + Dinner', 'Two meals a day for 30 days', 'daily', 30, 2, 100, 15],
    ],
  },
  {
    owner: { name: 'Ravi Nair', email: 'vendor2@tiffin.dev' },
    kitchen: { name: 'Coastal Dabba Co.', tagline: 'South Indian meals, homestyle', cuisine: ['South Indian', 'Kerala'], veg: false, rating: 4.5, ratingCount: 860, deliveryMins: 35, image: img('photo-1610192244261-3f33de3f55e4'), address: { line: 'Sector 2, HSR Layout, Bengaluru', lat: 12.9116, lng: 77.6474 } },
    menu: [
      ['South Meals', 'Rice, sambar, rasam, poriyal, curd, papad', 110, true, 'Meals', 'photo-1630383249896-424e482df921'],
      ['Kerala Fish Curry Meal', 'Matta rice, fish curry, thoran', 189, false, 'Meals', 'photo-1626777552726-4a6b54c97e46'],
      ['Chicken Biryani', 'Dum biryani with raita', 179, false, 'Biryani', 'photo-1563379091339-03b21ab4a4f8'],
      ['Idli Vada Combo', '3 idli, 1 vada, chutney, sambar', 70, true, 'Breakfast', 'photo-1589301760014-d929f3979dbc'],
    ],
    plans: [
      ['Weekly Meals', 'South meals for 7 days', 'weekly', 7, 1, 105, 5],
      ['Monthly Non-Veg Mix', 'Alternate veg & non-veg, 30 days', 'daily', 30, 1, 140, 10],
    ],
  },
  {
    owner: { name: 'Harpreet Kaur', email: 'vendor3@tiffin.dev' },
    kitchen: { name: 'Green Leaf Tiffins', tagline: 'Healthy, low-oil, high-protein', cuisine: ['Healthy', 'Salads', 'Jain'], veg: true, rating: 4.6, ratingCount: 420, deliveryMins: 40, image: img('photo-1512621776951-a57141f2eefd'), address: { line: '1st Stage, BTM Layout, Bengaluru', lat: 12.9166, lng: 77.6101 } },
    menu: [
      ['Protein Power Bowl', 'Quinoa, chana, paneer tikka, greens', 189, true, 'Bowls', 'photo-1512621776951-a57141f2eefd'],
      ['Millet Khichdi', 'Foxtail millet, moong dal, ghee', 129, true, 'Bowls', 'photo-1645177628172-a94c1f96e6db'],
      ['Jain Thali', 'No onion, no garlic, 3 roti, dal, sabzi, rice', 139, true, 'Thali', 'photo-1626132647523-66f5bf380027'],
    ],
    plans: [['Fit Week', 'One healthy bowl a day for 7 days', 'weekly', 7, 1, 160, 8]],
  },
];

async function seed({ connect = true } = {}) {
  if (connect) await mongoose.connect(config.mongoUri);
  const emails = ['customer@tiffin.dev', 'rider@tiffin.dev', ...KITCHENS.map((k) => k.owner.email)];
  const old = await User.find({ email: { $in: emails } }).select('_id');
  const oldKitchens = await Kitchen.find({ owner: { $in: old.map((u) => u._id) } }).select('_id');
  const kIds = oldKitchens.map((k) => k._id);
  await Promise.all([
    MenuItem.deleteMany({ kitchen: { $in: kIds } }), Plan.deleteMany({ kitchen: { $in: kIds } }),
    Order.deleteMany({ kitchen: { $in: kIds } }), Subscription.deleteMany({ kitchen: { $in: kIds } }),
    Kitchen.deleteMany({ _id: { $in: kIds } }), User.deleteMany({ _id: { $in: old.map((u) => u._id) } }),
  ]);

  await User.create({ name: 'Aarav Mehta', email: 'customer@tiffin.dev', phone: '9876500001', password: PASSWORD, role: 'customer',
    address: { label: 'Home', line: '14, 6th Cross, Koramangala 4th Block, Bengaluru', lat: 12.9339, lng: 77.6305 } });
  await User.create({ name: 'Imran Khan', email: 'rider@tiffin.dev', phone: '9876500002', password: PASSWORD, role: 'delivery', isOnline: true,
    lastLocation: { lat: 12.9352, lng: 77.6245, at: new Date() } });

  for (const k of KITCHENS) {
    const owner = await User.create({ ...k.owner, phone: '9876500010', password: PASSWORD, role: 'vendor' });
    const kitchen = await Kitchen.create({ ...k.kitchen, owner: owner._id });
    await MenuItem.insertMany(k.menu.map(([name, description, price, veg, category, image]) => ({ kitchen: kitchen._id, name, description, price, veg, category, image: img(image) })));
    await Plan.insertMany(k.plans.map(([name, description, cadence, durationDays, mealsPerDay, pricePerMeal, discountPct]) => ({ kitchen: kitchen._id, name, description, cadence, durationDays, mealsPerDay, pricePerMeal, discountPct })));
  }
  console.log(`Seeded ${KITCHENS.length} kitchens. Demo password for all users: ${PASSWORD}`);
  console.log('customer@tiffin.dev | vendor@tiffin.dev | rider@tiffin.dev');
  if (connect) await mongoose.disconnect();
}

if (require.main === module) seed().catch((e) => { console.error(e); process.exit(1); });
module.exports = { seed, KITCHENS, PASSWORD };
