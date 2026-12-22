import axios from 'axios';

export const TOKEN_KEY = 'nutribudget_token';

const PUBLIC_PATHS = ['/', '/welcome', '/login', '/register'];

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

if (import.meta.env.PROD && !configuredApiBaseUrl) {
  throw new Error(
    'VITE_API_BASE_URL must be set to the HTTPS backend API URL in production.'
  );
}

const apiBaseUrl = (
  configuredApiBaseUrl || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');
const normalizedApiBaseUrl = /\/api$/i.test(apiBaseUrl)
  ? apiBaseUrl
  : `${apiBaseUrl}/api`;

const api = axios.create({
  baseURL: normalizedApiBaseUrl,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const applyFriendlyErrorMessage = (error, message) => {
  error.message = message;
  const existingData =
    typeof error.response?.data === 'object' && error.response.data !== null
      ? error.response.data
      : {};

  error.response = {
    ...(error.response || {}),
    data: {
      ...existingData,
      message,
    },
  };
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
      if (!PUBLIC_PATHS.includes(currentPath)) {
        window.location.replace('/login');
      }
      return Promise.reject(error);
    }

    if (error.code === 'ECONNABORTED') {
      applyFriendlyErrorMessage(
        error,
        'Koneksi ke server melebihi batas waktu. Silakan coba beberapa saat lagi.'
      );
    } else if (status === 429) {
      applyFriendlyErrorMessage(
        error,
        'Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi.'
      );
    } else if (status >= 500) {
      applyFriendlyErrorMessage(
        error,
        'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.'
      );
    }

    return Promise.reject(error);
  }
);

export default api;
