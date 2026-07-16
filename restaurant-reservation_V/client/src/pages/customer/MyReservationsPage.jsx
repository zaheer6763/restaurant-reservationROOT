import toast from 'react-hot-toast';

import { useMyReservations, useCancelReservation } from '@hooks/useReservations';
import { useConfirmDialog } from '@hooks/useConfirmDialog';
import { formatReservationDate, isCancellable } from '@utils/reservationHelpers';
import StatusBadge from '@components/reservations/StatusBadge';
import Skeleton from '@components/ui/Skeleton';
import EmptyState from '@components/ui/EmptyState';
import Button from '@components/ui/Button';
import ConfirmDialog from '@components/ui/ConfirmDialog';

const MyReservationsPage = () => {
  const { data: reservations, isLoading, isError } = useMyReservations();
  const cancelMutation = useCancelReservation();
  const { confirmState, requestConfirm, handleConfirm, handleCancel } = useConfirmDialog();

  const handleCancelClick = (reservation) => {
    requestConfirm({
      message: `Cancel your reservation for ${formatReservationDate(reservation.reservationDate)} at ${reservation.startTime}?`,
      onConfirm: () => {
        cancelMutation.mutate(reservation.id, {
          onSuccess: () => toast.success('Reservation cancelled'),
          onError: (err) => toast.error(err.message || 'Could not cancel that reservation'),
        });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
        Couldn&apos;t load your reservations right now. Please try refreshing the page.
      </p>
    );
  }

  if (reservations.length === 0) {
    return (
      <EmptyState
        title="No reservations yet"
        description="When you book a table, it'll show up here."
        actionLabel="Book a reservation"
        actionTo="/book"
      />
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Reservations</h1>

      <div className="mt-6 flex flex-col gap-3">
        {reservations.map((reservation) => (
          <div
            key={reservation.id}
            className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium text-gray-900 dark:text-gray-100">
                {formatReservationDate(reservation.reservationDate)} · {reservation.startTime}–
                {reservation.endTime}
              </p>
              <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
                Table {reservation.table?.tableNumber} · {reservation.guestCount} guest
                {reservation.guestCount > 1 ? 's' : ''}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <StatusBadge status={reservation.status} />
              {isCancellable(reservation) && (
                <Button
                  variant="danger"
                  onClick={() => handleCancelClick(reservation)}
                  disabled={cancelMutation.isPending}
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title="Cancel reservation?"
        message={confirmState?.message}
        confirmLabel="Yes, cancel it"
        cancelLabel="Never mind"
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
};

export default MyReservationsPage;
