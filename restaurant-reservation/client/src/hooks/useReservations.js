import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  bookReservation,
  getMyReservations,
  cancelReservation,
} from '@services/reservation.service';

export const MY_RESERVATIONS_KEY = ['reservations', 'my'];

/**
 * The current user's reservations. Shared by the Dashboard (for the
 * upcoming/past/cancelled cards) and the My Reservations page — both
 * read from the same cached query, so there's one network call, not two.
 */
export const useMyReservations = () =>
  useQuery({
    queryKey: MY_RESERVATIONS_KEY,
    queryFn: getMyReservations,
  });

export const useBookReservation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_RESERVATIONS_KEY });
    },
  });
};

export const useCancelReservation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_RESERVATIONS_KEY });
    },
  });
};
