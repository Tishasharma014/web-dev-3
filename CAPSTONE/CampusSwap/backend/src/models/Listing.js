const mongoose = require('mongoose');
const listingSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  category: { type: String, enum: ['Books', 'Notes', 'Electronics', 'Stationery', 'Hostel', 'Other'], default: 'Other' },
  price: { type: Number, min: 0, default: 0 },
  item_condition: { type: String, enum: ['New', 'Like New', 'Good', 'Fair'], default: 'Good' },
  image_url: { type: String, default: '' },
  status: { type: String, enum: ['active', 'removed'], default: 'active', index: true }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });
module.exports = mongoose.model('Listing', listingSchema);
