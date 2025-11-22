// src/config.ts
const isProduction = import.meta.env.PROD;

// If in production, use the Env Var. If local, default to localhost:3000
export const API_BASE_URL = isProduction 
  ? import.meta.env.VITE_API_URL 
  : 'http://localhost:3000';

export const getApiUrl = (endpoint: string) => `${API_BASE_URL}${endpoint}`;