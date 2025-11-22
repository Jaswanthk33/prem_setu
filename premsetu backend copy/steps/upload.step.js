const crypto = require('crypto');
const db = require('../lib/supabaseDb'); 

module.exports.config = {
  name: 'UploadPhoto',
  type: 'api',
  path: '/upload',
  method: 'POST',
  emits: ['photo.uploaded']
};

function hmacHash(raw) {
  const secret = process.env.TOKEN_SECRET || 'dev_secret';
  return crypto.createHmac('sha256', secret).update(raw).digest('hex');
}

module.exports.handler = async (req, { emit, logger }) => {
  // CORS Headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*", 
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (req.method === 'OPTIONS') {
    return { status: 200, headers: corsHeaders, body: {} };
  }

  try {
    // 1. Extract Data (Including Gender)
    const { email, storagePath, imageUrl, gender } = req.body || {};

    if (!email || !storagePath) {
      return { 
        status: 400, 
        headers: corsHeaders,
        body: { error: 'Email and Storage Path are required.' } 
      };
    }

    // 2. Create Job in DB (With Gender)
    const jobRow = await db.insert('jobs', {
      email: email,
      original_path: storagePath, 
      status: 'pending',
      gender: gender || 'neutral' // <--- New Column
    });

    const jobId = jobRow.id;
    
    // Generate security tokens
    const previewToken = crypto.randomBytes(24).toString('hex');
    const previewHash = hmacHash(previewToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); 

    await db.update('jobs', jobId, {
      preview_token_hash: previewHash,
      preview_token_expires_at: expiresAt
    });

    logger?.info?.(`[UploadPhoto] Job ${jobId} (${gender}) created.`);

    // 3. Emit Event
    await emit({ 
      topic: 'photo.uploaded', 
      data: { 
        jobId, 
        email,
        storagePath,
        signedUrl: imageUrl,
        gender: gender || 'neutral' // Pass gender to the next step too
      } 
    });

    return {
      status: 201,
      headers: corsHeaders,
      body: {
        jobId,
        message: "Upload registered."
      }
    };

  } catch (err) {
    logger?.error?.('[UploadPhoto] error', err);
    return { 
      status: 500, 
      headers: corsHeaders, 
      body: { error: err.message } 
    };
  }
};