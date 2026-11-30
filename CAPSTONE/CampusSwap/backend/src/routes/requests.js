const router = require('express').Router();
const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const ExchangeRequest = require('../models/ExchangeRequest');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
router.post('/', authenticate, async (req, res, next) => {
  try {
    const listingId = String(req.body.listing_id || '');
    const message = String(req.body.message || '').trim();
    if (!mongoose.isValidObjectId(listingId) || message.length < 5) return res.status(400).json({ success: false, message: 'A valid listing_id and message of at least 5 characters are required' });
    const listing = await Listing.findOne({ _id: listingId, status: 'active' });
    if (!listing) return res.status(404).json({ success: false, message: 'Active listing not found' });
    if (String(listing.user_id) === req.user.id) return res.status(400).json({ success: false, message: 'You cannot request your own listing' });
    const duplicate = await ExchangeRequest.findOne({ listing_id: listingId, requester_id: req.user.id, status: 'pending' });
    if (duplicate) return res.status(409).json({ success: false, message: 'You already have a pending request for this listing' });
    const request = await ExchangeRequest.create({ listing_id: listingId, requester_id: req.user.id, owner_id: listing.user_id, message });
    res.status(201).json({ success: true, message: 'Exchange request sent', data: { request: { id: String(request._id), listing_id: listingId, status: request.status } } });
  } catch (err) { next(err); }
});
async function requestRows(filter, counterpartField) {
  const rows = await ExchangeRequest.find(filter).sort({ created_at: -1 }).lean();
  const listingIds = [...new Set(rows.map(r => String(r.listing_id)))];
  const userIds = [...new Set(rows.map(r => String(r[counterpartField])))];
  const [listings, users] = await Promise.all([
    Listing.find({ _id: { $in: listingIds } }).select('title').lean(),
    User.find({ _id: { $in: userIds } }).select('name').lean()
  ]);
  const lm = new Map(listings.map(x => [String(x._id), x.title]));
  const um = new Map(users.map(x => [String(x._id), x.name]));
  return rows.map(r => ({ id: String(r._id), listing_id: String(r.listing_id), message: r.message, status: r.status, created_at: r.created_at, title: lm.get(String(r.listing_id)) || 'Listing unavailable', [counterpartField === 'owner_id' ? 'owner_name' : 'requester_name']: um.get(String(r[counterpartField])) || 'Student' }));
}
router.get('/sent', authenticate, async (req, res, next) => { try { res.json({ success: true, data: { requests: await requestRows({ requester_id: req.user.id }, 'owner_id') } }); } catch (e) { next(e); } });
router.get('/received', authenticate, async (req, res, next) => { try { res.json({ success: true, data: { requests: await requestRows({ owner_id: req.user.id }, 'requester_id') } }); } catch (e) { next(e); } });
router.patch('/:id/status', authenticate, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Request not found' });
    const status = req.body.status;
    if (!['accepted', 'rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be accepted or rejected' });
    const request = await ExchangeRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (String(request.owner_id) !== req.user.id) return res.status(403).json({ success: false, message: 'Only the listing owner can respond' });
    if (request.status !== 'pending') return res.status(400).json({ success: false, message: 'Only pending requests can be updated' });
    request.status = status; await request.save();
    res.json({ success: true, message: `Request ${status}`, data: { request: { id: String(request._id), status } } });
  } catch (err) { next(err); }
});
module.exports = router;
