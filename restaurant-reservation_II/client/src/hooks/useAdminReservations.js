import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  getAllReservations,
  updateReservationStatus,
  adminCancelReservation,
} from '@services/admin/reservation.service';

export const adminReservationsKey = (filters) => ['admin', 'reservations', filters];

/**
 * Returns { data: { reservations, meta }, isLoading, ... }.
 * placeholderData keeps the previous page's data on screen while the
 * next page loads, instead of flashing back to the loading skeleton
 * on every page/filter/sort change.
 */
export const useAdminReservations = (filters) =>
  useQuery({
    queryKey: adminReservationsKey(filters),
    queryFn: () => getAllReservations(filters),
    placeholderData: keepPreviousData,
  });

const useInvalidateAdminReservations = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['admin', 'reservations'] });
};

export const useUpdateReservationStatus = () => {
  const invalidate = useInvalidateAdminReservations();
  return useMutation({
    mutationFn: updateReservationStatus,
    onSuccess: invalidate,
  });
};

export const useAdminCancelReservation = () => {
  const invalidate = useInvalidateAdminReservations();
  return useMutation({
    mutationFn: adminCancelReservation,
    onSuccess: invalidate,
  });
};
