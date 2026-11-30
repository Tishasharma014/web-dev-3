function userView(user) {
  if (!user) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role, is_active: user.is_active, created_at: user.created_at };
}
function listingView(listing, owner) {
  return {
    id: String(listing._id), user_id: String(listing.user_id), title: listing.title,
    description: listing.description, category: listing.category, price: listing.price,
    condition: listing.item_condition, image_url: listing.image_url || '', status: listing.status,
    created_at: listing.created_at, owner_name: owner?.name || '', owner_email: owner?.email
  };
}
module.exports = { userView, listingView };
