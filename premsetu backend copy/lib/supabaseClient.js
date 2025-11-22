// lib/supabaseClient.js
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.warn('Supabase keys not set in .env. Some Steps will fail until you set them.');
}

const supabaseAdmin = createClient(SUPABASE_URL || '', SERVICE_KEY || '', {
  auth: {
    // increase timeout or customize as needed
  }
});

module.exports = { supabaseAdmin };
