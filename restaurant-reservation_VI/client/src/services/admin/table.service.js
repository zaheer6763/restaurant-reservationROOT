import axiosInstance from '../axiosInstance';

export const getAllTables = async () => {
  const { data } = await axiosInstance.get('/admin/tables');
  return data.data.tables;
};

export const createTable = async ({ tableNumber, capacity, status }) => {
  const { data } = await axiosInstance.post('/admin/tables', { tableNumber, capacity, status });
  return data.data.table;
};

export const updateTable = async ({ tableId, ...updates }) => {
  const { data } = await axiosInstance.patch(`/admin/tables/${tableId}`, updates);
  return data.data.table;
};

export const deleteTable = async (tableId) => {
  await axiosInstance.delete(`/admin/tables/${tableId}`);
  return tableId;
};
