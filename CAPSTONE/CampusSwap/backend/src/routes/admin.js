const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Listing = require('../models/Listing');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { userView, listingView } = require('../utils/serializers');
router.use(authenticate, requireAdmin);
router.get('/users', async (req, res, next) => { try { const users = await User.find().sort({ created_at: -1 }).lean(); res.json({ success: true, data: { users: users.map(userView) } }); } catch (e) { next(e); } });
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'User not found' });
    const isActive = req.body.is_active;
    if (typeof isActive !== 'boolean') return res.status(400).json({ success: false, message: 'is_active must be true or false' });
    if (req.params.id === req.user.id && !isActive) return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    const user = await User.findByIdAndUpdate(req.params.id, { is_active: isActive }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User status updated' });
  } catch (e) { next(e); }
});
router.get('/listings', async (req, res, next) => {
  try {
    const rows = await Listing.find().sort({ created_at: -1 }).lean();
    const users = await User.find({ _id: { $in: rows.map(x => x.user_id) } }).select('name email').lean();
    const map = new Map(users.map(u => [String(u._id), u]));
    res.json({ success: true, data: { listings: rows.map(l => listingView(l, map.get(String(l.user_id)))) } });
  } catch (e) { next(e); }
});
router.delete('/listings/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await Listing.findByIdAndUpdate(req.params.id, { status: 'removed' });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, message: 'Listing moderated/removed' });
  } catch (e) { next(e); }
});
module.exports = router;
