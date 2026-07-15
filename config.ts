// ============================================================
// Central configuration — edit this file to manage all settings
// ============================================================

// ----- AI Provider Switch -----
// Set to 'gemini' or 'nvidia' to choose which provider is active.
export const AI_PROVIDER: 'gemini' | 'nvidia' = 'nvidia';

// ----- Proxy Server -----
// Environment-driven so deployed/preview builds don't hit localhost.
// Set VITE_PROXY_BASE_URL in your environment to point at the deployed proxy.
export const PROXY_BASE_URL =
  (import.meta.env.VITE_PROXY_BASE_URL as string | undefined) ||
  'http://localhost:3001';

// ----- Gemini Settings -----
export const GEMINI_CONFIG = {
  model: 'gemini-2.5-pro',
  endpoint: `${PROXY_BASE_URL}/api/gemini`,
};

// ----- Nvidia / Llama Settings -----
export const NVIDIA_CONFIG = {
  textModel: 'meta/llama-3.1-8b-instruct',          // fast text-only (plan + report)
  visionModel: 'meta/llama-4-maverick-17b-128e-instruct', // fast vision (photo analysis)
  endpoint: `${PROXY_BASE_URL}/api/nvidia`,
  baseUrl: 'https://integrate.api.nvidia.com/v1',
};

// ----- Request Defaults -----
export const REQUEST_CONFIG = {
  defaultTemperature: 0.3,
  photoAnalysisTemperature: 0.1,
  // Gemini 2.5 Pro is a thinking model and can take 2-3 min for complex tasks.
  // Each timeout is tuned to the expected complexity of that operation.
  planTimeout: 180000,        // 3 min  — inspection plan generation
  photoTimeout: 120000,       // 2 min  — photo analysis
  reportTimeout: 180000,      // 3 min  — final report generation
  maxRetries: 2,
  retryDelay: 2000,           // ms — slightly longer gap between retries
  requestBodyLimit: '50mb',
};

// ----- Server -----
export const SERVER_CONFIG = {
  port: 3001,
};

// ----- Vite Dev Server -----
export const VITE_CONFIG = {
  port: 3000,
};
