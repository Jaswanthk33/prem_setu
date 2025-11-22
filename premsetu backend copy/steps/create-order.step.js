const Razorpay = require('razorpay');
const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'CreateOrder',
  type: 'api',
  path: '/create-order', 
  method: 'POST',
  emits: [] 
};

const BASE_PRICE_PAISE = 49900; // ₹499.00
const INCLUDED_COUNT = 20;
const EXTRA_PRICE_PAISE = 1000; // ₹10.00
const GST_RATE = 0.18;

module.exports.handler = async (req, { logger }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req.method === 'OPTIONS') return { status: 200, headers: corsHeaders, body: {} };

  try {
    const { 
      jobId, 
      email, 
      selectedPhotoIds,
      billingDetails // <--- New Object { name, address, city, state, pincode, gstin }
    } = req.body || {};

    if (!jobId || !email) return { status: 400, headers: corsHeaders, body: { error: "Missing Data" } };

    // 1. VALIDATE ADDRESS (Required for GST)
    if (!billingDetails || !billingDetails.address || !billingDetails.state || !billingDetails.pincode) {
      return { status: 400, headers: corsHeaders, body: { error: "Billing address is required for tax invoice." } };
    }

    // 2. CALCULATE PRICE & TAX
    const count = selectedPhotoIds.length;
    const extraCount = Math.max(0, count - INCLUDED_COUNT);
    const totalAmount = BASE_PRICE_PAISE + (extraCount * EXTRA_PRICE_PAISE); // Inclusive

    // Back-calculate GST
    const netAmount = Math.round(totalAmount / (1 + GST_RATE));
    const taxAmount = totalAmount - netAmount;

    logger.info(`[CreateOrder] ${email} | Total: ${totalAmount} | Tax: ${taxAmount}`);

    // 3. INIT RAZORPAY
    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    // 4. CREATE ORDER
    const options = {
      amount: totalAmount,  
      currency: "INR",
      receipt: `inv_${Date.now()}`,
      notes: { 
        jobId, 
        email,
        gst_state: billingDetails.state 
      }
    };

    const order = await instance.orders.create(options);
    if (!order || !order.id) throw new Error("Razorpay API failed");

    // 5. SAVE TO DB (With Full Billing Info)
    await db.insert('orders', {
      job_id: jobId,
      email: email,
      razorpay_order_id: order.id,
      amount_in_paise: totalAmount,
      tax_amount_in_paise: taxAmount,
      net_amount_in_paise: netAmount,
      currency: "INR",
      status: 'created',
      selected_photo_ids: selectedPhotoIds,
      // Save Address
      billing_name: billingDetails.name,
      billing_address: billingDetails.address,
      billing_city: billingDetails.city,
      billing_state: billingDetails.state,
      billing_pincode: billingDetails.pincode,
      billing_gstin: billingDetails.gstin
    });

    return {
      status: 200,
      headers: corsHeaders,
      body: {
        success: true,
        orderId: order.id,
        amount: totalAmount,
        currency: "INR",
        keyId: process.env.RAZORPAY_KEY_ID 
      }
    };

  } catch (err) {
    logger.error('[CreateOrder] Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};