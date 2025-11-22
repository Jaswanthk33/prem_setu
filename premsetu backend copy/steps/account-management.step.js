// steps/account-management.step.js
const { db } = require('../lib/devDb');

module.exports.config = {
  name: 'AccountMgmt',
  type: 'api',
  path: '/account',
  method: 'POST',
  emits: []
};

module.exports.handler = async (req) => {
  const { action, email } = req.body || {};
  if (!action || !email) return { status: 400, body: { error: 'action and email required' } };

  const profile = db.selectOne('profiles', { email });
  if (!profile) return { status: 404, body: { error: 'profile not found; likely payment not completed' } };

  if (action === 'list-photos') {
    const orders = db.select('orders').filter(o => o.email === email && (o.status === 'paid' || o.status === 'delivered'));
    const photoIds = new Set();
    orders.forEach(o => (o.selected_photo_ids || []).forEach(pid => photoIds.add(pid)));
    const photos = db.select('photos').filter(p => photoIds.has(p.id) && p.status === 'delivered');
    return { status: 200, body: { photos } };
  }

  if (action === 'delete-account') {
    const orders = db.select('orders').filter(o => o.email === email);
    const photoIds = new Set();
    orders.forEach(o => (o.selected_photo_ids || []).forEach(pid => photoIds.add(pid)));

    db.raw((data) => {
      data.photos = data.photos.filter(p => !photoIds.has(p.id));
      data.orders = data.orders.filter(o => o.email !== email);
      data.payments = data.payments.filter(p => p.order_id ? !orders.some(o => o.id === p.order_id) : true);
      data.profiles = data.profiles.filter(pr => pr.email !== email);
      return data;
    });

    return { status: 200, body: { ok: true } };
  }

  return { status: 400, body: { error: 'unknown action' } };
};
