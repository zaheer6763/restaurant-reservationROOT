import axiosInstance from '../axiosInstance';

export const getAllUsers = async (filters = {}) => {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.role) params.role = filters.role;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;

  const { data } = await axiosInstance.get('/admin/users', { params });
  return { users: data.data.users, meta: data.meta };
};
