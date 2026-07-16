import axiosInstance from '../axiosInstance';

export const getAnalyticsOverview = async (days = 7) => {
  const { data } = await axiosInstance.get('/admin/analytics/overview', { params: { days } });
  return data.data;
};
