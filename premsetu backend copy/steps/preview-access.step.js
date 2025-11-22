// steps/preview-access.step.js
const crypto = require('crypto');
const db = require('../lib/supabaseDb');
const { supabaseAdmin } = require('../lib/supabaseClient');

function hmacHash(raw) {
  const secret = process.env.TOKEN_SECRET || 'dev_secret';
  return crypto.createHmac('sha256', secret).update(raw).digest('hex');
}

module.exports.config = {
  name: 'PreviewAccess',
  type: 'api',
  path: '/preview',
  method: 'POST',
  emits: []
};

module.exports.handler = async (req) => {
  const { jobId, previewToken } = req.body || {};
  if (!jobId || !previewToken) return { status: 400, body: { error: 'jobId and previewToken required' } };

  const job = await db.selectOne('jobs', { id: jobId });
  if (!job) return { status: 404, body: { error: 'job not found' } };

  if (!job.preview_token_hash || new Date(job.preview_token_expires_at) < new Date()) {
    return { status: 403, body: { error: 'Preview token expired or missing' } };
  }
  if (hmacHash(previewToken) !== job.preview_token_hash) {
    return { status: 403, body: { error: 'Invalid preview token' } };
  }

  // Optional: enforce preview_views_count and preview_max_views here (not implemented below)
  const photos = await db.select('photos', { job_id: jobId, status: 'preview' });

  const bucket = process.env.SUPABASE_BUCKET;
  const now = new Date();

  const results = await Promise.all(photos.map(async (p) => {
    // prefer precomputed signed url
    if (p.preview_signed_url && p.preview_signed_url_expires_at && new Date(p.preview_signed_url_expires_at) > now) {
      return { id: p.id, url: p.preview_signed_url, metadata: p.metadata || {} };
    }
    // else generate on-demand and store it (best-effort)
    const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(p.path, 60 * 60);
    if (error) throw error;
    const signedUrl = data.signedUrl;
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.update('photos', p.id, { preview_signed_url: signedUrl, preview_signed_url_expires_at: expiresAt }).catch(()=>{});
    return { id: p.id, url: signedUrl, metadata: p.metadata || {} };
  }));

  // optional: increment preview_views_count in jobs (atomic increment recommended in real prod)
  // await db.raw(`update jobs set preview_views_count = preview_views_count + 1 where id = $1`, [jobId]);

  return { status: 200, body: { photos: results } };
};
