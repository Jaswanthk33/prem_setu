// lib/supabaseDb.js
const { supabaseAdmin } = require('./supabaseClient');

// wrapper methods we will use in Steps
async function insert(table, row) {
  const { data, error } = await supabaseAdmin.from(table).insert([row]).select().single();
  if (error) throw error;
  return data;
}

async function update(table, id, changes) {
  const { data, error } = await supabaseAdmin.from(table).update(changes).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

async function select(table, filter = {}) {
  // naive: if filter empty return all
  let query = supabaseAdmin.from(table).select('*');
  for (const k of Object.keys(filter)) {
    query = query.eq(k, filter[k]);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

async function selectOne(table, filter) {
  const rows = await select(table, filter);
  return rows[0] || null;
}

async function raw(fn) {
  // not used often; left for parity
  throw new Error('raw not implemented for supabaseDb');
}

async function createSignedPreviewUrl(path, expiresSeconds = 60 * 60) {
  // path is the storage object path inside the bucket
  const bucket = process.env.SUPABASE_BUCKET;
  const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, expiresSeconds);
  if (error) throw error;
  return data.signedUrl;
}

module.exports = {
  insert,
  update,
  select,
  selectOne,
  raw,
  createSignedPreviewUrl
};
