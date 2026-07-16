import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAllReservations,
  updateReservationStatus,
  adminCancelReservation,
} from '@services/admin/reservation.service';

export const adminReservationsKey = (filters) => ['admin', 'reservations', filters];

export const useAdminReservations = (filters) =>
  useQuery({
    queryKey: adminReservationsKey(filters),
    queryFn: () => getAllReservations(filters),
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
