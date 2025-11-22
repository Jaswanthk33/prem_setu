// steps/razorpay-webhook.step.js
const { db } = require('../lib/devDb');

module.exports.config = {
  name: 'RazorpayWebhook',
  type: 'api',
  path: '/webhooks/razorpay',
  method: 'POST',
  emits: []
};

module.exports.handler = async (req, { emit }) => {
  const event = req.body || {};
  const razorpay_order_id = event?.payload?.payment?.entity?.order_id;
  const razorpay_payment_id = event?.payload?.payment?.entity?.id;

  const order = db.selectOne('orders', { razorpay_order_id });
  if (order) {
    db.update('orders', order.id, { status: 'paid' });
    db.insert('payments', {
      order_id: order.id,
      razorpay_payment_id,
      razorpay_order_id,
      status: 'succeeded',
      raw_webhook: event
    });

    await emit({ topic: 'payment.succeeded', data: { orderId: order.id, razorpay_payment_id } });
  } else {
    // store webhook for audit even if no matching order
    db.insert('payments', { order_id: null, razorpay_payment_id, razorpay_order_id, status: 'unknown', raw_webhook: event });
  }

  return { status: 200 };
};
