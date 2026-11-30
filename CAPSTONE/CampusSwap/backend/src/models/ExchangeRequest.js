const mongoose = require('mongoose');
const requestSchema = new mongoose.Schema({
  listing_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
  requester_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });
requestSchema.index({ listing_id: 1, requester_id: 1, status: 1 });
module.exports = mongoose.model('ExchangeRequest', requestSchema);
