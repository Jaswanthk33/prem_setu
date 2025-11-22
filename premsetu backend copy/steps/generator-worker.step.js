// const Replicate = require('replicate');
// const { supabaseAdmin } = require('../lib/supabaseClient');
// const db = require('../lib/supabaseDb');
// const fetch = globalThis.fetch;
// const { getRandomPrompts } = require('../lib/prompts');
// const { th } = require('zod/v4/locales');

// module.exports.config = {
//   name: 'GeneratorWorker',
//   type: 'event',
//   subscribes: ['photo.uploaded'],
//   emits: ['generation.completed']
// };

// const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });

// // --- CONFIGURATION (PAID MODE) ---
// const TOTAL_PHOTOS = 3;
// const CONCURRENCY = 3; // Increased for paid accounts (Can try 8-10 if stable)
// const DEST_BUCKET = 'generated-previews';
// const MODEL_ID = "bytedance/seedream-4";

// // Helper: Wait
// const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// async function downloadToBuffer(url) {
//   const res = await fetch(url);
//   if (!res.ok) throw new Error(`Download failed: ${res.status}`);
//   return Buffer.from(await res.arrayBuffer());
// }

// // WRAPPER: Smart Retry Logic
// async function runReplicateWithRetry(input, retries = 5) {
//   for (let i = 0; i < retries; i++) {
//     try {
//       return await replicate.run(MODEL_ID, { input });
//     } catch (err) {
//       const msg = err.toString();
//       // Retry on Rate Limits (429) or Server Busy (503)
//       if (msg.includes('429') || msg.includes('Too Many Requests') || msg.includes('503')) {
//         // Exponential Backoff: 2s, 4s, 8s, 16s...
//         const delay = 2000 * Math.pow(2, i);
//         console.warn(`[Replicate] Busy/Limit. Retrying in ${delay/1000}s...`);
//         await wait(delay);
//         continue;
//       }
//       throw err; // Throw valid errors (like 'Invalid Input') immediately
//     }
//   }
//   throw new Error('Replicate failed after max retries');
// }

// async function generateOne(i, job, inputImageUrl, logger, theme) {
//   try {
//     logger.info(`[Gen] Starting '${theme.name}' (Photo ${i})...`);

//     // 1. SETUP AI INPUT
//     const input = {
//       // prompt: theme.prompt,
//       // image_input: [inputImageUrl], // Array format for Seedream
//       // width: 1024,
//       // height: 1024,
//       // size: "1024x1024",
//       // aspect_ratio: "1:1",
//       // enhance_prompt: true,
//       // negative_prompt: "ugly, deformed, blurry, low quality, distorted face, mutation, bad anatomy, extra limbs",
//       // num_outputs: 1,
//       size: "4K",
//       width: 2048,
//       height: 2048,
//       prompt: theme.prompt,
//       num_outputs: 1, 
//       max_images: 1,
//       image_input: [inputImageUrl],
//       aspect_ratio: "3:4",
//       enhance_prompt: true,
//       sequential_image_generation: "disabled"
//     };

//     // 2. RUN REPLICATE
//     const output = await runReplicateWithRetry(input);
    
//     // Handle Output
//     let imageUrl = Array.isArray(output) ? output[0] : output;
//     if (typeof imageUrl !== 'string' && imageUrl?.url) imageUrl = imageUrl.url;

//     if (!imageUrl) throw new Error("No image URL returned");

//     // 3. SAVE TO SUPABASE
//     const buffer = await downloadToBuffer(imageUrl);
//     const storagePath = `${job.id}/gen_${i}.jpg`; 
    
//     const { error } = await supabaseAdmin.storage
//       .from(DEST_BUCKET)
//       .upload(storagePath, buffer, { contentType: 'image/jpeg', upsert: true });

//     if (error) throw error;

//     // 4. SAVE TO DB
//     await db.insert('photos', {
//       job_id: job.id,
//       path: storagePath,
//       status: 'completed',
//       metadata: { 
//         index: i, 
//         model: 'seedream-4',
//         theme_name: theme.name 
//       }
//     });

//     logger.info(`[Gen] Success: ${theme.name} (Photo ${i})`);
//     return { ok: true };

//   } catch (err) {
//     logger.error(`[Gen] Error '${theme.name}': ${err.message}`);
//     return { ok: false };
//   }
// }

// module.exports.handler = async (event, { emit, logger }) => {
//   try {
//     const payload = event.data || event; 
//     const { jobId, signedUrl, gender } = payload;

//     if (!jobId) {
//       logger.error("[Generator] No Job ID provided");
//       return;
//     }

//     logger.info(`[Generator] Processing Job ${jobId} (Paid Tier Config)`);

//     const job = await db.selectOne('jobs', { id: jobId });
//     if (!job) return;

//     await db.update('jobs', jobId, { status: 'generating' });

//     // Regenerate Signed URL if needed
//     let activeUrl = signedUrl;
//     if (!activeUrl) {
//       const { data } = await supabaseAdmin.storage
//         .from('raw-uploads')
//         .createSignedUrl(job.original_path, 3600);
//       activeUrl = data?.signedUrl;
//     }

//     // Theme Selection
//     const targetGender = gender || job.gender || 'neutral';
//     const selectedThemes = getRandomPrompts(targetGender, TOTAL_PHOTOS);
    
//     logger.info(`[Generator] Queuing ${selectedThemes.length} themes...`);

//     // --- PROMISE POOL PATTERN (Faster than Chunking) ---
//     // This ensures we always have 'CONCURRENCY' tasks running.
//     // When one finishes, the next one starts immediately.
    
//     const tasks = selectedThemes.map((theme, idx) => {
//       return () => generateOne(idx + 1, job, activeUrl, logger, theme);
//     });

//     // Helper to run pool
//     async function runPool(tasks, limit) {
//       const results = [];
//       const executing = [];
      
//       for (const task of tasks) {
//         const p = Promise.resolve().then(() => task());
//         results.push(p);
        
//         if (limit <= tasks.length) {
//           const e = p.then(() => executing.splice(executing.indexOf(e), 1));
//           executing.push(e);
//           if (executing.length >= limit) {
//             await Promise.race(executing);
//           }
//         }
//       }
//       return Promise.all(results);
//     }

//     await runPool(tasks, CONCURRENCY);

//     await db.update('jobs', jobId, { status: 'generated' });
//     logger.info(`[Generator] Job ${jobId} All Done.`);
    
//     await emit({ topic: 'generation.completed', data: { jobId } });
    
//     return { status: 200, body: { success: true } };

//   } catch (error) {
//     logger.error("[Generator] Critical Error", error);
//     return { status: 500, error: error.message };
//   }
// };

const Replicate = require('replicate');
const { supabaseAdmin } = require('../lib/supabaseClient');
const db = require('../lib/supabaseDb');
const fetch = globalThis.fetch;
const { getRandomPrompts } = require('../lib/prompts');

module.exports.config = {
  name: 'GeneratorWorker',
  type: 'event',
  subscribes: ['photo.uploaded'],
  emits: ['generation.completed']
};

const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });

// --- CONFIGURATION ---
const TOTAL_PHOTOS = 1;
const CONCURRENCY = 1; // Can handle 5 concurrent requests on paid tier
const DEST_BUCKET = 'generated-previews';
const MODEL_ID = "bytedance/seedream-4";

// Helper: Wait
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function downloadToBuffer(url) {
  console.log(`[Gen] Downloading from: ${url}`); // Debug log
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// WRAPPER: Retry Logic
async function runReplicateWithRetry(input, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await replicate.run(MODEL_ID, { input });
    } catch (err) {
      const msg = err.toString();
      if (msg.includes('429') || msg.includes('Too Many Requests') || msg.includes('503')) {
        const delay = 2000 * Math.pow(2, i); // 2s, 4s, 8s...
        console.warn(`[Replicate] Busy/Limit. Retrying in ${delay/1000}s...`);
        await wait(delay);
        continue;
      }
      throw err; 
    }
  }
  throw new Error('Replicate failed after max retries');
}

async function generateOne(i, job, inputImageUrl, logger, theme) {
  try {
    logger.info(`[Gen] Starting '${theme.name}' (Photo ${i})...`);

    const input = {
      size: "4K",
      width: 2048,
      height: 2048,
      prompt: theme.prompt,
      num_outputs: 1, 
      max_images: 1,
      image_input: [inputImageUrl],
      aspect_ratio: "3:4",
      enhance_prompt: true, 
      sequential_image_generation: "disabled"
    };

    // 2. RUN REPLICATE
    const output = await runReplicateWithRetry(input);
    
    // --- FIX: ROBUST URL EXTRACTION ---
    // Replicate outputs can be Strings, Arrays, or File Objects.
    // String() forces it to the URL representation.
    let rawOutput = Array.isArray(output) ? output[0] : output;
    let imageUrl = String(rawOutput);

    // Verify we actually got a URL (starts with http)
    if (!imageUrl.startsWith('http')) {
       // Fallback: If it's an object with a .url property
       if (rawOutput?.url) imageUrl = String(rawOutput.url);
    }

    if (!imageUrl || !imageUrl.startsWith('http')) {
       throw new Error(`Invalid URL returned: ${imageUrl}`);
    }
    // ----------------------------------

    // 3. SAVE TO SUPABASE
    const buffer = await downloadToBuffer(imageUrl);
    const storagePath = `${job.id}/gen_${i}.jpg`; 
    
    const { error } = await supabaseAdmin.storage
      .from(DEST_BUCKET)
      .upload(storagePath, buffer, { contentType: 'image/jpeg', upsert: true });

    if (error) throw error;

    // 4. SAVE TO DB
    await db.insert('photos', {
      job_id: job.id,
      path: storagePath,
      status: 'completed',
      metadata: { 
        index: i, 
        model: 'seedream-4',
        theme_name: theme.name 
      }
    });

    logger.info(`[Gen] Success: ${theme.name} (Photo ${i})`);
    return { ok: true };

  } catch (err) {
    logger.error(`[Gen] Error '${theme.name}': ${err.message}`);
    return { ok: false };
  }
}

module.exports.handler = async (event, { emit, logger }) => {
  try {
    const payload = event.data || event; 
    const { jobId, signedUrl, gender } = payload;

    if (!jobId) {
      logger.error("[Generator] No Job ID provided");
      return;
    }

    logger.info(`[Generator] Processing Job ${jobId}`);

    const job = await db.selectOne('jobs', { id: jobId });
    if (!job) return;

    await db.update('jobs', jobId, { status: 'generating' });

    let activeUrl = signedUrl;
    if (!activeUrl) {
      const { data } = await supabaseAdmin.storage
        .from('raw-uploads')
        .createSignedUrl(job.original_path, 3600);
      activeUrl = data?.signedUrl;
    }

    const targetGender = gender || job.gender || 'neutral';
    const selectedThemes = getRandomPrompts(targetGender, TOTAL_PHOTOS);
    
    logger.info(`[Generator] Queuing ${selectedThemes.length} themes...`);

    // Promise Pool to manage concurrency
    const tasks = selectedThemes.map((theme, idx) => {
      return () => generateOne(idx + 1, job, activeUrl, logger, theme);
    });

    async function runPool(tasks, limit) {
      const results = [];
      const executing = [];
      for (const task of tasks) {
        const p = Promise.resolve().then(() => task());
        results.push(p);
        if (limit <= tasks.length) {
          const e = p.then(() => executing.splice(executing.indexOf(e), 1));
          executing.push(e);
          if (executing.length >= limit) await Promise.race(executing);
        }
      }
      return Promise.all(results);
    }

    await runPool(tasks, CONCURRENCY);

    await db.update('jobs', jobId, { status: 'generated' });
    logger.info(`[Generator] Job ${jobId} All Done.`);
    
    await emit({ topic: 'generation.completed', data: { jobId } });
    
    return { status: 200, body: { success: true } };

  } catch (error) {
    logger.error("[Generator] Critical Error", error);
    return { status: 500, error: error.message };
  }
};