import axiosInstance from '../axiosInstance';

export const getAllUsers = async () => {
  const { data } = await axiosInstance.get('/admin/users');
  return data.data.users;
};
