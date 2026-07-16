import axiosInstance from './axiosInstance';

/**
 * Auth service — thin wrappers around the /api/auth endpoints.
 * Every call returns response.data directly (the ApiResponse envelope
 * from the backend: { success, message, data }).
 */

export const registerUser = async ({ name, email, password }) => {
  const { data } = await axiosInstance.post('/auth/register', { name, email, password });
  return data;
};

export const loginUser = async ({ email, password }) => {
  const { data } = await axiosInstance.post('/auth/login', { email, password });
  return data;
};

export const getCurrentUser = async () => {
  const { data } = await axiosInstance.get('/auth/me');
  return data;
};

export const logoutUser = async () => {
  const { data } = await axiosInstance.post('/auth/logout');
  return data;
};
