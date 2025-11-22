const { supabaseAdmin } = require('../lib/supabaseClient');

module.exports.config = {
  name: 'CleanupCron',
  type: 'cron',
  cron: '0 * * * *', // Runs every hour
  emits: []
};

const RAW_BUCKET = 'raw-uploads';
const PREVIEW_BUCKET = 'generated-previews';

// --- FIX: Cron handler receives context as the first argument ---
module.exports.handler = async ({ logger }) => {
  const NOW = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

  try {
    logger.info('[Cleanup] Starting cleanup routine...');

    // --- STAGE 1: PRIVACY WIPE (24 Hours) ---
    // Goal: Remove the user's uploaded photo, but KEEP the generated AI results.
    const { data: privacyJobs, error: privacyError } = await supabaseAdmin
      .from('jobs')
      .select('id, original_path')
      .not('original_path', 'is', null) // Only if source still exists
      .lt('created_at', new Date(NOW - ONE_DAY).toISOString())
      .limit(50);

    if (privacyError) logger.error(`[Cleanup] Privacy query failed: ${privacyError.message}`);
    
    if (privacyJobs && privacyJobs.length > 0) {
      logger.info(`[Cleanup] Found ${privacyJobs.length} jobs for Privacy Wipe (Source delete).`);
      
      for (const job of privacyJobs) {
        // Delete from Storage
        const { error: rmError } = await supabaseAdmin.storage.from(RAW_BUCKET).remove([job.original_path]);
        
        if (rmError) {
             logger.warn(`[Cleanup] Failed to remove source file: ${job.original_path}`);
        } else {
             // Update DB to remove link (Audit trail)
             await supabaseAdmin
               .from('jobs')
               .update({ original_path: null })
               .eq('id', job.id);
               
             logger.info(`[Cleanup] Privacy Wipe complete for Job ${job.id}`);
        }
      }
    }

    // --- STAGE 2: STORAGE CLEANUP (30 Days) ---
    // Goal: Remove "Waste" AI photos (Unpaid jobs or Unselected photos).
    const { data: oldJobs, error: storageError } = await supabaseAdmin
      .from('jobs')
      .select('*, orders(*)')
      .lt('created_at', new Date(NOW - THIRTY_DAYS).toISOString())
      .neq('status', 'archived') // Don't process already archived jobs
      .limit(50);

    if (storageError) logger.error(`[Cleanup] Storage query failed: ${storageError.message}`);

    if (oldJobs && oldJobs.length > 0) {
      logger.info(`[Cleanup] Found ${oldJobs.length} old jobs (>30 days) for Storage Cleanup.`);

      for (const job of oldJobs) {
        const paidOrder = job.orders?.find(o => o.status === 'paid');
        
        // 1. List all AI files for this job
        const { data: files } = await supabaseAdmin.storage.from(PREVIEW_BUCKET).list(job.id);
        
        // If folder is empty or doesn't exist, just mark archived
        if (!files || files.length === 0) {
             await supabaseAdmin.from('jobs').update({ status: 'archived' }).eq('id', job.id);
             continue;
        }

        let pathsToDelete = [];
        let idsToDelete = [];

        if (!paidOrder) {
          // Case A: Never Paid -> Delete Everything
          pathsToDelete = files.map(f => `${job.id}/${f.name}`);
          // We will delete rows via DB query below
        } else {
          // Case B: Paid -> Delete ONLY Unselected
          const selectedIds = paidOrder.selected_photo_ids || [];
          
          // Fetch all photo rows to match filenames to IDs
          const { data: allPhotos } = await supabaseAdmin
            .from('photos')
            .select('id, path')
            .eq('job_id', job.id);
            
          const wastePhotos = allPhotos.filter(p => !selectedIds.includes(p.id));
          
          pathsToDelete = wastePhotos.map(p => p.path);
          idsToDelete = wastePhotos.map(p => p.id);
        }

        // Execute Deletion
        if (pathsToDelete.length > 0) {
          await supabaseAdmin.storage.from(PREVIEW_BUCKET).remove(pathsToDelete);
          logger.info(`[Cleanup] Removed ${pathsToDelete.length} expired files for Job ${job.id}`);
        }

        if (idsToDelete.length > 0) {
          await supabaseAdmin.from('photos').delete().in('id', idsToDelete);
        } else if (!paidOrder) {
           // If unpaid, wipe all rows for this job
           await supabaseAdmin.from('photos').delete().eq('job_id', job.id);
        }

        // Mark as Archived so we don't check it again
        await supabaseAdmin.from('jobs').update({ status: 'archived' }).eq('id', job.id);
      }
    }

  } catch (err) {
    logger.error('[Cleanup] Critical Error', err);
  }
};