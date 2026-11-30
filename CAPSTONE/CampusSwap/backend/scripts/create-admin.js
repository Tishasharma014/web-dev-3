require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
(async () => {
  try {
    const [name, email, password] = process.argv.slice(2);
    if (!name || !email || !password || password.length < 8) throw new Error('Usage: npm run create-admin -- "Admin Name" admin@example.com StrongPassword');
    await connectDB();
    const normalized = email.toLowerCase();
    const password_hash = await bcrypt.hash(password, 12);
    await User.findOneAndUpdate({ email: normalized }, { name, email: normalized, password_hash, role: 'admin', is_active: true }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
    console.log(`Admin account ready: ${normalized}`);
    process.exit(0);
  } catch (e) { console.error(e.message); process.exit(1); }
})();
