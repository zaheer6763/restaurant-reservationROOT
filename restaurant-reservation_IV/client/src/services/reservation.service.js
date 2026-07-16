import axiosInstance from './axiosInstance';

/**
 * Reservation service. Unlike auth.service.js (which returns the raw
 * ApiResponse envelope for AuthContext to unwrap), these functions
 * return already-unwrapped data — the entity or array itself. That's
 * deliberate: these are consumed directly as React Query `data`, and
 * making every hook/page re-unwrap `{ success, data: { reservation } } }`
 * would just be repeated boilerplate for no benefit here.
 */

export const bookReservation = async ({ reservationDate, startTime, guestCount }) => {
  const { data } = await axiosInstance.post('/reservations', {
    reservationDate,
    startTime,
    guestCount,
  });
  return data.data.reservation;
};

export const getMyReservations = async () => {
  const { data } = await axiosInstance.get('/reservations/my');
  return data.data.reservations;
};

export const cancelReservation = async (reservationId) => {
  const { data } = await axiosInstance.delete(`/reservations/${reservationId}`);
  return data.data.reservation;
};
