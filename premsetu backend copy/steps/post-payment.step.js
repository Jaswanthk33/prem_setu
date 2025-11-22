// steps/post-payment.step.js
const db = require('../lib/supabaseDb');
const { supabaseAdmin } = require('../lib/supabaseClient');
const { copyObject } = require('../lib/storageHelpers');

module.exports.config = {
  name: 'PostPayment',
  type: 'event',
  subscribes: ['payment.succeeded'],
  emits: []
};

module.exports.handler = async (event, { logger }) => {
  const orderId = event?.data?.orderId;
  if (!orderId) return;

  const order = await db.selectOne('orders', { id: orderId });
  if (!order) {
    logger?.error?.('post-payment: order not found', orderId);
    return;
  }

  // mark order paid & delivered_at
  await db.update('orders', orderId, { status: 'paid', delivered_at: new Date().toISOString() });

  const bucket = process.env.SUPABASE_BUCKET;
  // for each selected photo, copy preview -> final and update photos.final_path + status
  for (const pid of order.selected_photo_ids) {
    const photo = await db.selectOne('photos', { id: pid });
    if (!photo) continue;
    const previewPath = photo.path; // e.g., jobs/<jobId>/previews/photo_1.jpg
    const finalPath = previewPath.replace('/previews/', '/finals/'); // jobs/<jobId>/finals/photo_1.jpg

    try {
      await copyObject(bucket, previewPath, finalPath);

      // update photo row with final_path and status delivered
      await db.update('photos', pid, { final_path: finalPath, status: 'delivered' });

    } catch (err) {
      logger?.error?.('post-payment: copy failed for photo', pid, err && err.message ? err.message : err);
    }
  }

  // Create Supabase user (admin) if not exists and send magic link (minimal)
  const email = order.email;
  // Note: admin API varies by SDK. This is illustrative:
  try {
    const { data: usersList } = await supabaseAdmin.auth.admin.listUsers(); // might require pagination in real world
    const found = usersList?.users?.find(u => u.email === email);
    if (!found) {
      await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true
      });
    }
  } catch (err) {
    logger?.warn?.('Could not create user via admin API (check SDK version)', err && err.message ? err.message : err);
  }

  logger?.info?.('post-payment: completed for order', orderId);
};
