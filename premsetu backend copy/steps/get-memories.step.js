const { supabaseAdmin } = require('../lib/supabaseClient');

module.exports.config = {
  name: 'GetMemories',
  type: 'api',
  path: '/get-memories', 
  method: 'GET',
  emits: []
};

const BUCKET = 'generated-previews';
const LINK_EXPIRY = 3600; 

module.exports.handler = async (req, { logger }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req && req.method === 'OPTIONS') return { status: 200, headers: corsHeaders, body: {} };

  try {
    // EXTRACT USER ID (Robust Method)
    const userId = 
      req.query?.userId || 
      req.queryParams?.userId || 
      (req.url.match(/[?&]userId=([^&]+)/) || [])[1];

    if (!userId) {
      return { status: 400, headers: corsHeaders, body: { error: "Missing User ID" } };
    }

    // FETCH PHOTOS (ADMIN MODE)
    const { data: photos, error: fetchError } = await supabaseAdmin
      .from('photos')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: false });

    if (fetchError) {
      logger.error(`[GetMemories] DB Error: ${fetchError.message}`);
      throw fetchError;
    }

    // SIGN URLS
    const memories = await Promise.all(photos.map(async (p) => {
      try {
        if (!p.path) return null;

        const { data, error } = await supabaseAdmin.storage
          .from(BUCKET)
          .createSignedUrl(p.path, LINK_EXPIRY);

        if (error) return null;

        return {
          id: p.id,
          url: data.signedUrl,
          created_at: p.created_at,
          index: p.metadata?.index || 0,
          theme_name: p.metadata?.theme_name
        };
      } catch (err) { return null; }
    }));

    const validMemories = memories.filter(m => m !== null);

    return {
      status: 200,
      headers: corsHeaders,
      body: {
        success: true,
        photos: validMemories
      }
    };

  } catch (err) {
    logger.error('[GetMemories] Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};