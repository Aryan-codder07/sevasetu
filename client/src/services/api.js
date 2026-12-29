// ============================================================
// Axios API Helper (client/src/services/api.js)
// React ke saare pages isi file ke through Backend API ko call karte hain.
// Har request me JWT token automatic attach ho jata hai!
// ============================================================

import axios from 'axios';

// Backend API ka base URL (.env se aata hai, e.g., http://localhost:5000/api)
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: har API call jaane se pehle localStorage se JWT token jod do
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sevasetu_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: agar token expire/invalid ho (401), to saved login clean kar do
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && !window.location.pathname.includes('/login')) {
      const token = localStorage.getItem('sevasetu_token');
      if (token) {
        localStorage.removeItem('sevasetu_token');
        localStorage.removeItem('sevasetu_user');
      }
    }
    return Promise.reject(error);
  }
);

// Backend se aane wala error message cleanly nikalne ke liye helper
export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || err?.message || fallback;

// PDF Invoice download link (token query param me lagta hai kyunki new tab me open hota hai)
export const getInvoiceUrl = (bookingId) => {
  const token = localStorage.getItem('sevasetu_token');
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  return `${base}/payment/${bookingId}/invoice?token=${encodeURIComponent(token || '')}`;
};

export default api;
