const { supabaseAdmin } = require('../lib/supabaseClient');
const db = require('../lib/supabaseDb');

module.exports.config = {
  name: 'GetJobPreviews',
  type: 'api',
  path: '/job-previews', 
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

  if (req && req.method === 'OPTIONS') {
    return { status: 200, headers: corsHeaders, body: {} };
  }

  try {
    // --- THE FIX: Use 'queryParams' ---
    // Based on your logs, this is where the framework stores ?jobId=...
    const { jobId } = req.queryParams || {};

    if (!jobId) {
      return { 
        status: 400, 
        headers: corsHeaders, 
        body: { error: "Missing 'jobId' in URL parameter." } 
      };
    }

    // 2. CHECK JOB STATUS
    const job = await db.selectOne('jobs', { id: jobId });
    
    if (!job) {
      return { status: 404, headers: corsHeaders, body: { error: "Job not found" } };
    }

    // If job is processing, return status but empty list
    if (job.status === 'generating' || job.status === 'pending') {
      return { 
        status: 200, 
        headers: corsHeaders, 
        body: { 
          status: job.status, 
          photos: [] 
        } 
      };
    }

    // 3. FETCH PHOTOS
    const photos = await db.select('photos', { job_id: jobId });

    // 4. GENERATE FRESH SIGNED URLS
    const photosWithLinks = await Promise.all(photos.map(async (p) => {
      try {
        if (!p.path) return null;
        
        const { data } = await supabaseAdmin.storage
          .from(BUCKET)
          .createSignedUrl(p.path, LINK_EXPIRY);
        
        return data ? { id: p.id, index: p.metadata?.index || 0, url: data.signedUrl } : null;
      } catch (err) { return null; }
    }));

    const validPhotos = photosWithLinks.filter(p => p !== null).sort((a, b) => a.index - b.index);

    return {
      status: 200,
      headers: corsHeaders,
      body: {
        status: job.status,
        jobId: job.id,
        photos: validPhotos
      }
    };

  } catch (err) {
    logger.error('[GetPreviews] Critical Error', err);
    return { status: 500, headers: corsHeaders, body: { error: err.message } };
  }
};