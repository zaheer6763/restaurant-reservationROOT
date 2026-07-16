import axiosInstance from '../axiosInstance';

export const getAdminStats = async () => {
  const { data } = await axiosInstance.get('/admin/dashboard/stats');
  return data.data.stats;
};
