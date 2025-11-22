const Razorpay = require('razorpay');
const crypto = require('crypto');
const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'VerifyPayment',
  type: 'api',
  path: '/verify-payment',
  method: 'POST',
  emits: ['payment.success'] 
};

module.exports.handler = async (req, { emit, logger }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req.method === 'OPTIONS') return { status: 200, headers: corsHeaders, body: {} };

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return { status: 400, headers: corsHeaders, body: { error: "Missing payment details" } };
    }

    // CRYPTOGRAPHIC CHECK
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      logger.error(`[VerifyPayment] FRAUD ALERT. Signature mismatch for Order ${razorpay_order_id}`);
      return { status: 400, headers: corsHeaders, body: { error: "Invalid Payment Signature" } };
    }

    // FIND ORDER
    const order = await db.selectOne('orders', { razorpay_order_id: razorpay_order_id });
    
    if (!order) {
      return { status: 404, headers: corsHeaders, body: { error: "Order not found" } };
    }

    // MARK PAID
    await db.update('orders', order.id, {
      status: 'paid',
      razorpay_payment_id: razorpay_payment_id,
      updated_at: new Date().toISOString()
    });

    logger.info(`[VerifyPayment] Success! Order ${order.id} marked as PAID.`);

    // EMIT EVENT (Triggers Account Creation & Email)
    await emit({ 
      topic: 'payment.success', 
      data: { 
        orderId: order.id, 
        jobId: order.job_id,
        email: order.email,
        amount: order.amount_in_paise
      } 
    });

    return { status: 200, headers: corsHeaders, body: { success: true } };

  } catch (err) {
    logger.error('[VerifyPayment] Critical Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};