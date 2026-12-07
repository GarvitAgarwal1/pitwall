import axios from 'axios';

/**
 * Pitwall Base HTTP Client
 * Uses VITE_API_BASE_URL (defaulting to /api/v1 via Vite dev proxy or same-origin).
 */
const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  '/api/v1';

const http = axios.create({
  baseURL: BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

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
