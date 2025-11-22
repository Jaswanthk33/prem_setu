const { supabaseAdmin } = require('../lib/supabaseClient');

module.exports.config = {
  name: 'DeleteAccount',
  type: 'api',
  path: '/delete-account', 
  method: 'POST',
  emits: []
};

const BUCKET = 'generated-previews';

module.exports.handler = async (req, { logger }) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req && req.method === 'OPTIONS') return { status: 200, headers: corsHeaders, body: {} };

  try {
    const { userId, email } = req.body || {};

    if (!userId || !email) return { status: 400, headers: corsHeaders, body: { error: "Missing User Details" } };

    logger.info(`[DeleteAccount] Starting NUKE for ${email} (${userId})`);

    // 1. CLEANUP STORAGE (Files)
    const { data: photos } = await supabaseAdmin
      .from('photos')
      .select('path')
      .eq('owner_id', userId);

    if (photos && photos.length > 0) {
      const paths = photos.map(p => p.path).filter(p => p);
      // Delete in batches of 100 if needed, but usually fine for small sets
      const { error: storageError } = await supabaseAdmin.storage.from(BUCKET).remove(paths);
      if (storageError) logger.error(`[DeleteAccount] Storage delete error: ${storageError.message}`);
      else logger.info(`[DeleteAccount] Removed ${paths.length} files from storage.`);
    }

    // 2. CLEANUP DATABASE (Tables) - Explicitly delete to prevent FK errors
    
    // Delete Photos
    const { error: photoError } = await supabaseAdmin.from('photos').delete().eq('owner_id', userId);
    if (photoError) logger.error(`[DeleteAccount] Photo row delete error: ${photoError.message}`);
    
    // Delete Orders
    const { error: orderError } = await supabaseAdmin.from('orders').delete().eq('user_id', userId);
    if (orderError) logger.error(`[DeleteAccount] Order row delete error: ${orderError.message}`);

    // 3. DELETE AUTH USER (The Final Blow)
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (deleteError) {
      logger.error(`[DeleteAccount] Auth delete failed: ${deleteError.message}`);
      throw deleteError;
    }

    logger.info(`[DeleteAccount] User ${email} has been permanently deleted.`);

    return { status: 200, headers: corsHeaders, body: { success: true } };

  } catch (err) {
    logger.error('[DeleteAccount] Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};