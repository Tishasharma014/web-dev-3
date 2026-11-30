const router = require('express').Router();
const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { listingView } = require('../utils/serializers');
const categories = ['Books','Notes','Electronics','Stationery','Hostel','Other'];
const conditions = ['New','Like New','Good','Fair'];
router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '' } = req.query;
    const filter = { status: 'active' };
    if (category && categories.includes(category)) filter.category = category;
    if (search.trim()) filter.$or = [{ title: { $regex: search.trim(), $options: 'i' } }, { description: { $regex: search.trim(), $options: 'i' } }];
    const rows = await Listing.find(filter).sort({ created_at: -1 }).lean();
    const owners = await User.find({ _id: { $in: rows.map(x => x.user_id) }, is_active: true }).select('name').lean();
    const ownerMap = new Map(owners.map(x => [String(x._id), x]));
    const listings = rows.filter(x => ownerMap.has(String(x.user_id))).map(x => listingView(x, ownerMap.get(String(x.user_id))));
    res.json({ success: true, data: { listings } });
  } catch (err) { next(err); }
});
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await Listing.findOne({ _id: req.params.id, status: 'active' }).lean();
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    const owner = await User.findOne({ _id: listing.user_id, is_active: true }).select('name').lean();
    if (!owner) return res.status(404).json({ success: false, message: 'Listing not found' });
    res.json({ success: true, data: { listing: listingView(listing, owner) } });
  } catch (err) { next(err); }
});
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { title, description, category = 'Other', price = 0, condition = 'Good', image_url = '' } = req.body;
    if (!title?.trim() || !description?.trim()) return res.status(400).json({ success: false, message: 'Title and description are required' });
    if (!categories.includes(category) || !conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Invalid category or condition' });
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ success: false, message: 'Price must be a non-negative number' });
    const listing = await Listing.create({ user_id: req.user.id, title, description, category, price: amount, item_condition: condition, image_url: String(image_url || '').trim() });
    res.status(201).json({ success: true, message: 'Listing created', data: { listing: listingView(listing, req.user) } });
  } catch (err) { next(err); }
});
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await Listing.findOne({ _id: req.params.id, status: { $ne: 'removed' } });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (String(listing.user_id) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'You can edit only your own listing' });
    const { title, description, category, price, condition, image_url = '' } = req.body;
    if (!title?.trim() || !description?.trim() || !categories.includes(category) || !conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Valid title, description, category and condition are required' });
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ success: false, message: 'Invalid price' });
    Object.assign(listing, { title, description, category, price: amount, item_condition: condition, image_url: String(image_url || '').trim() });
    await listing.save();
    res.json({ success: true, message: 'Listing updated', data: { listing: listingView(listing, req.user) } });
  } catch (err) { next(err); }
});
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Listing not found' });
    const listing = await Listing.findOne({ _id: req.params.id, status: { $ne: 'removed' } });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (String(listing.user_id) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'You can delete only your own listing' });
    listing.status = 'removed'; await listing.save();
    res.json({ success: true, message: 'Listing removed' });
  } catch (err) { next(err); }
});
module.exports = router;
