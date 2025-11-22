const { supabaseAdmin } = require('../lib/supabaseClient');
const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'DeletePhoto',
  type: 'api',
  path: '/delete-photo', 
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
    const { photoId, userId } = req.body || {};

    if (!photoId || !userId) return { status: 400, headers: corsHeaders, body: { error: "Missing IDs" } };

    // 1. Verify Ownership & Get Path
    const photo = await db.selectOne('photos', { id: photoId });
    
    if (!photo || photo.owner_id !== userId) {
      return { status: 403, headers: corsHeaders, body: { error: "Unauthorized or photo not found" } };
    }

    // 2. Delete from Storage
    if (photo.path) {
      const { error: storageError } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove([photo.path]);
      
      if (storageError) logger.warn(`[DeletePhoto] Storage delete failed: ${storageError.message}`);
    }

    // 3. Delete from Database
    // Supabase helper might not have delete, using raw query via admin client for safety
    const { error: dbError } = await supabaseAdmin
      .from('photos')
      .delete()
      .eq('id', photoId);

    if (dbError) throw dbError;

    logger.info(`[DeletePhoto] Deleted photo ${photoId} for user ${userId}`);

    return { status: 200, headers: corsHeaders, body: { success: true } };

  } catch (err) {
    logger.error('[DeletePhoto] Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};