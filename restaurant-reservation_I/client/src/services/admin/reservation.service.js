import axiosInstance from '../axiosInstance';

/**
 * filters: { date?, status?, search? } — all optional, sent as query params.
 */
export const getAllReservations = async (filters = {}) => {
  const params = {};
  if (filters.date) params.date = filters.date;
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;

  const { data } = await axiosInstance.get('/admin/reservations', { params });
  return data.data.reservations;
};

export const updateReservationStatus = async ({ reservationId, status }) => {
  const { data } = await axiosInstance.patch(`/admin/reservations/${reservationId}`, { status });
  return data.data.reservation;
};

export const adminCancelReservation = async (reservationId) => {
  const { data } = await axiosInstance.delete(`/admin/reservations/${reservationId}`);
  return data.data.reservation;
};
