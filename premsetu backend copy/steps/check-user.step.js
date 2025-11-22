const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'CheckUser',
  type: 'api',
  path: '/check-user', // POST http://localhost:3000/check-user
  method: 'POST',
  emits: []
};

module.exports.handler = async (req, { logger }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req && req.method === 'OPTIONS') {
    return { status: 200, headers: corsHeaders, body: {} };
  }

  try {
    const { email } = req.body || {};

    if (!email) {
      return { status: 400, headers: corsHeaders, body: { error: "Email required" } };
    }

    // Check if this email has any orders associated with it
    // We use 'orders' table because that confirms they are a "Purchased User"
    const orders = await db.select('orders', { email: email });
    
    const exists = orders && orders.length > 0;

    if (!exists) {
      logger.info(`[CheckUser] Login attempt failed. Non-customer: ${email}`);
      return { 
        status: 404, 
        headers: corsHeaders, 
        body: { 
          exists: false, 
          message: "No account found. Please create a photoshoot first." 
        } 
      };
    }

    logger.info(`[CheckUser] Customer verified: ${email}`);

    return {
      status: 200,
      headers: corsHeaders,
      body: { exists: true }
    };

  } catch (err) {
    logger.error('[CheckUser] Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};