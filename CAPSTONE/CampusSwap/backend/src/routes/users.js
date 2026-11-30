const router = require('express').Router();
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { userView } = require('../utils/serializers');
router.get('/me', authenticate, (req, res) => res.json({ success: true, data: { user: req.user } }));
router.put('/me', authenticate, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (name.length < 2) return res.status(400).json({ success: false, message: 'Name must have at least 2 characters' });
    const user = await User.findByIdAndUpdate(req.user.id, { name }, { new: true, runValidators: true });
    res.json({ success: true, message: 'Profile updated', data: { user: userView(user) } });
  } catch (err) { next(err); }
});
module.exports = router;
