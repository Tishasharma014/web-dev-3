const test = require('node:test');
const assert = require('node:assert/strict');
const { userView, listingView } = require('../src/utils/serializers');

test('userView returns public user fields and excludes password data', () => {
  const result = userView({ _id: 'u123', name: 'A Student', email: 'student@example.com', role: 'student', is_active: true, password_hash: 'secret' });
  assert.equal(result.id, 'u123');
  assert.equal(result.name, 'A Student');
  assert.equal(Object.hasOwn(result, 'password_hash'), false);
});

test('listingView maps Mongo identifiers to frontend-compatible IDs', () => {
  const result = listingView({ _id: 'l123', user_id: 'u123', title: 'Notebook', description: 'Unused', category: 'Stationery', price: 20, item_condition: 'New', image_url: '', status: 'active' }, { name: 'A Student' });
  assert.equal(result.id, 'l123');
  assert.equal(result.user_id, 'u123');
  assert.equal(result.condition, 'New');
  assert.equal(result.owner_name, 'A Student');
});
