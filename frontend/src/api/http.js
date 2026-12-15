import axios from 'axios';

/**
 * Pitwall Base HTTP Client
 * Uses VITE_API_BASE_URL (defaulting to /api/v1 via Vite dev proxy or same-origin).
 */
const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  '/api/v1';

const GET_CACHE = new Map();
const INFLIGHT_GET = new Map();
const MAX_CACHE_ENTRIES = 300;

function stableParamsString(params) {
  if (!params || typeof params !== 'object') return '';
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.length ? JSON.stringify(entries) : '';
}

function resolveGetTtlMs(url) {
  if (typeof url !== 'string') return 120000;
  if (url.includes('/news')) return 90000;
  return 300000;
}

function shouldBypassCache(url, config) {
  if (!url || typeof url !== 'string') return true;
  if (config?.cache === false || config?.params?.refresh === true) return true;
  return (
    url.includes('/live/') ||
    url.includes('/replay/') ||
    url.includes('/health') ||
    url.includes('/ready')
  );
}

function setCachedGet(key, data, ttlMs) {
  if (GET_CACHE.has(key)) GET_CACHE.delete(key);
  GET_CACHE.set(key, { data, expiresAt: Date.now() + ttlMs });
  if (GET_CACHE.size > MAX_CACHE_ENTRIES) {
    const oldestKey = GET_CACHE.keys().next().value;
    GET_CACHE.delete(oldestKey);
  }
}

function withCallerSignal(sharedPromise, signal) {
  if (!signal) return sharedPromise;
  if (signal.aborted) {
    const err = new Error('canceled');
    err.name = 'CanceledError';
    return Promise.reject(err);
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      const err = new Error('canceled');
      err.name = 'CanceledError';
      reject(err);
    };
    signal.addEventListener('abort', onAbort, { once: true });
    sharedPromise.then(
      (val) => {
        signal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const rawGet = http.get.bind(http);
http.get = (url, config = {}) => {
  if (shouldBypassCache(url, config)) {
    return rawGet(url, config);
  }

  const key = `${url}?${stableParamsString(config?.params)}`;
  const cached = GET_CACHE.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    GET_CACHE.delete(key);
    GET_CACHE.set(key, cached);
    return withCallerSignal(Promise.resolve(cached.data), config?.signal);
  }
  if (cached) GET_CACHE.delete(key);

  let shared = INFLIGHT_GET.get(key);
  if (!shared) {
    const { signal: _callerSignal, cacheResponse, ...forwardConfig } = config || {};
    shared = rawGet(url, forwardConfig)
      .then((data) => {
        if (!cacheResponse || cacheResponse(data)) {
          setCachedGet(key, data, config?.cacheTtlMs || resolveGetTtlMs(url));
        }
        return data;
      })
      .finally(() => {
        INFLIGHT_GET.delete(key);
      });
    INFLIGHT_GET.set(key, shared);
  }

  return withCallerSignal(shared, config?.signal);
};

http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let message = 'An unexpected network error occurred';
    let statusCode = 500;
    if (error.response) {
      statusCode = error.response.status;
      const data = error.response.data;
      if (typeof data === 'string') {
        message = data;
      } else if (data && typeof data === 'object') {
        message = data.detail || data.message || data.error || JSON.stringify(data);
      }
    } else if (error.request) {
      message = 'No response received from Pitwall API server.';
      statusCode = 0;
    } else {
      message = error.message;
    }

    const enhancedError = new Error(message);
    enhancedError.status = statusCode;
    enhancedError.originalError = error;
    return Promise.reject(enhancedError);
  }
);

export default http;
export { http, BASE_URL };
