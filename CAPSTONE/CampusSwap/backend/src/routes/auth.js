const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { userView } = require('../utils/serializers');
function makeToken(user) { return jwt.sign({ id: String(user._id), role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }); }
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    if (String(name).trim().length < 2 || String(password).length < 8) return res.status(400).json({ success: false, message: 'Name must have at least 2 characters and password at least 8 characters' });
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    if (await User.exists({ email: cleanEmail })) return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    const password_hash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: String(name).trim(), email: cleanEmail, password_hash });
    res.status(201).json({ success: true, message: 'Account created', data: { user: userView(user), token: makeToken(user) } });
  } catch (err) { next(err); }
});
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required' });
    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password_hash');
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (!user.is_active) return res.status(403).json({ success: false, message: 'Account is inactive' });
    res.json({ success: true, message: 'Login successful', data: { user: userView(user), token: makeToken(user) } });
  } catch (err) { next(err); }
});
module.exports = router;
