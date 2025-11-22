// steps/selection.step.js
// Selection API -> validates token, selected photos, creates orders row and Razorpay order
const crypto = require('crypto');
const fetch = globalThis.fetch || require('node-fetch');
const db = require('../lib/supabaseDb');
const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;

function hmacHash(raw) {
  const secret = process.env.TOKEN_SECRET || 'dev_secret';
  return crypto.createHmac('sha256', secret).update(raw).digest('hex');
}

module.exports.config = {
  name: 'Selection',
  type: 'api',
  path: '/selection',
  method: 'POST',
  emits: ['payment.initiated']
};

/*
Request body:
{
  jobId: "<job id>",
  previewToken: "<token returned by /upload>",
  selectedPhotoIds: ["uuid1", "uuid2", ...]  // expected length 20
}

Response:
{
  orderId: "<local order id>",
  razorpayOrderId: "<razorpay order id>",
  amount: 12345,
  currency: "INR",
  razorpayKeyId: "rzp_test_..."
}
*/

async function createRazorpayOrder(amount, receipt) {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay keys not configured in env');
  }
  const body = {
    amount: Number(amount), // paise
    currency: 'INR',
    receipt: String(receipt),
    payment_capture: 1 // auto capture; change to 0 if you want manual capture
  };

  const url = 'https://api.razorpay.com/v1/orders';
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await res.json();
  if (!res.ok) {
    const message = data && data.error ? JSON.stringify(data.error) : `status ${res.status}`;
    throw new Error(`Razorpay order creation failed: ${message}`);
  }
  return data; // contains id, amount, currency, receipt, etc
}

module.exports.handler = async (req, { emit, logger }) => {
  try {
    const body = req.body || {};
    const { jobId, previewToken, selectedPhotoIds } = body;

    if (!jobId || !previewToken || !Array.isArray(selectedPhotoIds)) {
      return { status: 400, body: { error: 'jobId, previewToken, selectedPhotoIds required' } };
    }

    // enforce count == 20 (business rule). adjust if you want variable counts.
    if (selectedPhotoIds.length !== 20) {
      return { status: 400, body: { error: 'You must select exactly 20 photos' } };
    }

    // fetch job and validate preview token
    const job = await db.selectOne('jobs', { id: jobId });
    if (!job) return { status: 404, body: { error: 'job not found' } };

    // token checks
    if (!job.preview_token_hash || !job.preview_token_expires_at) {
      return { status: 403, body: { error: 'preview token missing' } };
    }
    if (new Date(job.preview_token_expires_at) < new Date()) {
      return { status: 403, body: { error: 'preview token expired' } };
    }
    if (hmacHash(previewToken) !== job.preview_token_hash) {
      return { status: 403, body: { error: 'invalid preview token' } };
    }

    // verify selectedPhotoIds belong to job and are preview status
    // fetch photos from DB
    const photos = await db.select('photos', { job_id: jobId });
    const photoMap = new Map(photos.map(p => [p.id, p]));
    // check membership
    for (const pid of selectedPhotoIds) {
      const p = photoMap.get(pid);
      if (!p) {
        return { status: 400, body: { error: `photo ${pid} does not belong to job ${jobId}` } };
      }
      if (p.status !== 'preview') {
        return { status: 400, body: { error: `photo ${pid} is not available for selection (status=${p.status})` } };
      }
    }

    // calculate amount (paise)
    const perPhoto = Number(process.env.PRICE_PER_PHOTO_PAISE || 499); // default 499 paise => ₹4.99
    const fixedFee = Number(process.env.ORDER_FIXED_FEE_PAISE || 0);
    const amount = (perPhoto * selectedPhotoIds.length) + fixedFee;

    // create orders row in DB (status 'created' pending payment)
    const orderPayload = {
      job_id: jobId,
      selected_photo_ids: selectedPhotoIds,
      amount_in_paise: amount,
      currency: 'INR',
      status: 'created',
      created_at: new Date().toISOString()
      // email is not known at this step
    };

    const order = await db.insert('orders', orderPayload);

    // create Razorpay order (server-side)
    const razorData = await createRazorpayOrder(amount, order.id);

    // persist razorpay order id & raw response into payments/orders as needed
    await db.update('orders', order.id, {
      razorpay_order_id: razorData.id,
      status: 'payment_initiated'
    });

    // Optionally create a payments row (skeleton) to be filled by webhook later
    await db.insert('payments', {
      order_id: order.id,
      razorpay_order_id: razorData.id,
      status: 'initiated',
      raw_webhook: null,
      created_at: new Date().toISOString()
    });

    // Emit event so other steps can subscribe if needed
    await emit({ topic: 'payment.initiated', data: { orderId: order.id, razorpayOrderId: razorData.id } });

    // Return order info for frontend to start Razorpay Checkout
    return {
      status: 200,
      body: {
        orderId: order.id,
        razorpayOrderId: razorData.id,
        amount: razorData.amount,
        currency: razorData.currency,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID
      }
    };

  } catch (err) {
    logger?.error?.('[Selection] error', err && (err.stack || err));
    return { status: 500, body: { error: (err && err.message) || String(err) } };
  }
};
