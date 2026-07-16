import { useState } from 'react';
import toast from 'react-hot-toast';

import {
  useAdminReservations,
  useUpdateReservationStatus,
  useAdminCancelReservation,
} from '@hooks/useAdminReservations';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import { formatReservationDate } from '@utils/reservationHelpers';
import StatusBadge from '@components/reservations/StatusBadge';
import ReservationFilters from '@components/admin/ReservationFilters';
import ReservationStatusControl from '@components/admin/ReservationStatusControl';
import Skeleton from '@components/ui/Skeleton';
import EmptyState from '@components/ui/EmptyState';
import Button from '@components/ui/Button';

const AdminReservationsPage = () => {
  const [filters, setFilters] = useState({ date: '', status: '', search: '' });
  // Date/status change infrequently (fine to query immediately), but
  // search is typed character-by-character — debounce just that so
  // typing "smith" doesn't fire 5 separate requests.
  const debouncedSearch = useDebouncedValue(filters.search, 400);
  const queryFilters = { ...filters, search: debouncedSearch };

  const { data: reservations, isLoading, isError } = useAdminReservations(queryFilters);
  const updateStatusMutation = useUpdateReservationStatus();
  const cancelMutation = useAdminCancelReservation();

  const handleUpdateStatus = (reservation, status) => {
    updateStatusMutation.mutate(
      { reservationId: reservation.id, status },
      {
        onSuccess: () => toast.success(`Reservation marked as ${status}`),
        onError: (err) => toast.error(err.message || 'Could not update reservation'),
      }
    );
  };

  const handleCancel = (reservation) => {
    const confirmed = window.confirm(
      `Cancel ${reservation.customer?.name}'s reservation for ${formatReservationDate(reservation.reservationDate)} at ${reservation.startTime}?`
    );
    if (!confirmed) return;

    cancelMutation.mutate(reservation.id, {
      onSuccess: () => toast.success('Reservation cancelled'),
      onError: (err) => toast.error(err.message || 'Could not cancel reservation'),
    });
  };

  const isCancellable = (r) => r.status === 'pending' || r.status === 'confirmed';

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Reservations</h1>

      <div className="mt-4">
        <ReservationFilters
          filters={filters}
          onChange={setFilters}
          onClear={() => setFilters({ date: '', status: '', search: '' })}
        />
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        )}

        {isError && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            Couldn&apos;t load reservations right now. Please try refreshing the page.
          </p>
        )}

        {!isLoading && !isError && reservations.length === 0 && (
          <EmptyState
            title="No reservations match these filters"
            description="Try a different date, status, or search term."
          />
        )}

        {!isLoading && !isError && reservations.length > 0 && (
          <div className="flex flex-col gap-3">
            {reservations.map((reservation) => (
              <div
                key={reservation.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {reservation.customer?.name}{' '}
                    <span className="font-normal text-gray-500">({reservation.customer?.email})</span>
                  </p>
                  <p className="mt-0.5 text-sm text-gray-600">
                    {formatReservationDate(reservation.reservationDate)} · {reservation.startTime}–
                    {reservation.endTime} · Table {reservation.table?.tableNumber} ·{' '}
                    {reservation.guestCount} guest{reservation.guestCount > 1 ? 's' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={reservation.status} />
                  <ReservationStatusControl
                    reservation={reservation}
                    isUpdating={updateStatusMutation.isPending}
                    onUpdateStatus={(status) => handleUpdateStatus(reservation, status)}
                  />
                  {isCancellable(reservation) && (
                    <Button
                      variant="danger"
                      disabled={cancelMutation.isPending}
                      onClick={() => handleCancel(reservation)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReservationsPage;
