require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
(async () => {
  try {
    await connectDB();
    const password_hash = await bcrypt.hash('Student123!', 12);
    const user = await User.findOneAndUpdate({ email: 'demo@campusswap.local' }, { name: 'CampusSwap Demo', email: 'demo@campusswap.local', password_hash, role: 'student', is_active: true }, { upsert: true, new: true });
    const samples = [
      ['Engineering Mathematics Textbook', 'A useful reference book in good condition. Pickup on campus.', 'Books', 250, 'Good', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=900'],
      ['Handwritten DSA Notes', 'Neatly organised data structures and algorithms notes.', 'Notes', 100, 'Like New', 'https://images.unsplash.com/photo-1455390582262-044c981b8d7e?w=900'],
      ['Scientific Calculator', 'Fully working calculator, lightly used.', 'Electronics', 450, 'Good', 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=900'],
      ['Desk Organiser Set', 'Stationery organiser set, clean and ready to use.', 'Stationery', 80, 'Like New', 'https://images.unsplash.com/photo-1455390582262-044c981b8d7e?w=900']
    ];
    for (const [title, description, category, price, item_condition, image_url] of samples) {
      await Listing.updateOne({ user_id: user._id, title }, { $set: { user_id: user._id, title, description, category, price, item_condition, image_url, status: 'active' } }, { upsert: true });
    }
    console.log('Demo data ready. Login: demo@campusswap.local / Student123!');
    process.exit(0);
  } catch (e) { console.error(e); process.exit(1); }
})();
