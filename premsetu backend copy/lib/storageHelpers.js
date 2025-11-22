// lib/storageHelpers.js
// Helper utilities for Supabase Storage used by Motia Steps:
// - uploadLocalFileToStorage(bucket, storagePath, localPath)
// - copyObject(bucket, fromPath, toPath)
// - downloadToBuffer(bucket, path)

const fs = require('fs');
const { supabaseAdmin } = require('./supabaseClient');

async function uploadLocalFileToStorage(bucket, storagePath, localPath, contentType = 'image/jpeg') {
  if (!fs.existsSync(localPath)) {
    throw new Error('local file not found: ' + localPath);
  }
  const buffer = fs.readFileSync(localPath);
  const key = storagePath.replace(/^\/+/, '');
  const { data, error } = await supabaseAdmin.storage.from(bucket).upload(key, buffer, { contentType, upsert: true });
  if (error) throw error;
  return data;
}

async function downloadToBuffer(bucket, storagePath) {
  const key = storagePath.replace(/^\/+/, '');
  const { data, error } = await supabaseAdmin.storage.from(bucket).download(key);
  if (error) throw error;
  // data is a ReadableStream in Node — convert to buffer
  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function copyObject(bucket, fromPath, toPath, contentType = 'image/jpeg') {
  // Downloads then uploads to create a copy (Supabase has no direct copy API)
  const buf = await downloadToBuffer(bucket, fromPath);
  const destKey = toPath.replace(/^\/+/, '');
  const { data, error } = await supabaseAdmin.storage.from(bucket).upload(destKey, buf, { contentType, upsert: true });
  if (error) throw error;
  return data;
}

module.exports = {
  uploadLocalFileToStorage,
  downloadToBuffer,
  copyObject
};
