import axios from 'axios';

/**
 * Single Axios instance used across the app. All feature-specific
 * services (e.g. reservationService, authService) should import this
 * rather than calling axios directly, so base config and error
 * normalization stay in one place.
 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  // The JWT lives in an httpOnly cookie set by the server (see
  // server/controllers/auth.controller.js). withCredentials makes the
  // browser send that cookie automatically on every request — there is
  // deliberately NO manual token handling here (no localStorage, no
  // Authorization header). httpOnly means client-side JS can never read
  // the token, so it can't be stolen via an XSS payload.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Response interceptor: normalize error shape so calling code can
 * always rely on `error.message` and `error.statusCode` regardless of
 * whether it's a network error, timeout, or API error response.
 */
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      return Promise.reject({
        statusCode: status,
        message: data?.message || 'Something went wrong',
        errors: data?.errors || [],
        raw: error,
      });
    }

    if (error.request) {
      return Promise.reject({
        statusCode: 0,
        message: 'Network error — please check your connection',
        errors: [],
        raw: error,
      });
    }

    return Promise.reject({
      statusCode: 0,
      message: error.message,
      errors: [],
      raw: error,
    });
  }
);

export default axiosInstance;
