import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import {
  useAdminReservations,
  useUpdateReservationStatus,
  useAdminCancelReservation,
} from '@hooks/useAdminReservations';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import { useConfirmDialog } from '@hooks/useConfirmDialog';
import { formatReservationDate } from '@utils/reservationHelpers';
import { exportReservationsCsv } from '@services/admin/reservation.service';
import StatusBadge from '@components/reservations/StatusBadge';
import ReservationFilters from '@components/admin/ReservationFilters';
import ReservationStatusControl from '@components/admin/ReservationStatusControl';
import Skeleton from '@components/ui/Skeleton';
import EmptyState from '@components/ui/EmptyState';
import Button from '@components/ui/Button';
import Pagination from '@components/ui/Pagination';
import ConfirmDialog from '@components/ui/ConfirmDialog';

const SORT_OPTIONS = [
  { value: 'reservationDate:desc', label: 'Date (newest first)' },
  { value: 'reservationDate:asc', label: 'Date (oldest first)' },
  { value: 'guestCount:desc', label: 'Party size (largest first)' },
  { value: 'guestCount:asc', label: 'Party size (smallest first)' },
  { value: 'createdAt:desc', label: 'Recently booked' },
];

const AdminReservationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    date: searchParams.get('date') || '',
    status: searchParams.get('status') || '',
    search: searchParams.get('search') || '',
    page: Number(searchParams.get('page')) || 1,
    sortBy: searchParams.get('sortBy') || 'reservationDate',
    sortOrder: searchParams.get('sortOrder') || 'desc',
  };

  const setFilters = (next) => {
    const params = new URLSearchParams();
    if (next.date) params.set('date', next.date);
    if (next.status) params.set('status', next.status);
    if (next.search) params.set('search', next.search);
    if (next.sortBy) params.set('sortBy', next.sortBy);
    if (next.sortOrder) params.set('sortOrder', next.sortOrder);
    // Any filter/sort change resets back to page 1 — staying on page 4
    // of a now-different result set would be confusing.
    setSearchParams(params);
  };

  const setPage = (page) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(page));
    setSearchParams(params);
  };

  // Date/status/sort change infrequently (fine to query immediately),
  // but search is typed character-by-character — debounce just that.
  const debouncedSearch = useDebouncedValue(filters.search, 400);
  const queryFilters = { ...filters, search: debouncedSearch, limit: 10 };

  const { data, isLoading, isError } = useAdminReservations(queryFilters);
  const updateStatusMutation = useUpdateReservationStatus();
  const cancelMutation = useAdminCancelReservation();
  const { confirmState, requestConfirm, handleConfirm, handleCancel } = useConfirmDialog();

  const handleUpdateStatus = (reservation, status) => {
    updateStatusMutation.mutate(
      { reservationId: reservation.id, status },
      {
        onSuccess: () => toast.success(`Reservation marked as ${status}`),
        onError: (err) => toast.error(err.message || 'Could not update reservation'),
      }
    );
  };

  const handleCancelClick = (reservation) => {
    requestConfirm({
      message: `Cancel ${reservation.customer?.name}'s reservation for ${formatReservationDate(reservation.reservationDate)} at ${reservation.startTime}?`,
      onConfirm: () => {
        cancelMutation.mutate(reservation.id, {
          onSuccess: () => toast.success('Reservation cancelled'),
          onError: (err) => toast.error(err.message || 'Could not cancel reservation'),
        });
      },
    });
  };

  const handleExport = async () => {
    try {
      await exportReservationsCsv(filters);
      toast.success('Export downloaded');
    } catch (err) {
      toast.error(err.message || 'Could not export reservations');
    }
  };

  const isCancellable = (r) => r.status === 'pending' || r.status === 'confirmed';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Reservations</h1>
        <Button variant="secondary" onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <ReservationFilters
            filters={filters}
            onChange={setFilters}
            onClear={() => setSearchParams(new URLSearchParams())}
          />
        </div>
        <div className="sm:w-64">
          <label htmlFor="sort" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Sort by
          </label>
          <select
            id="sort"
            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              setFilters({ ...filters, sortBy, sortOrder });
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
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
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Couldn&apos;t load reservations right now. Please try refreshing the page.
          </p>
        )}

        {!isLoading && !isError && data.reservations.length === 0 && (
          <EmptyState
            title="No reservations match these filters"
            description="Try a different date, status, or search term."
          />
        )}

        {!isLoading && !isError && data.reservations.length > 0 && (
          <>
            <div className="flex flex-col gap-3">
              {data.reservations.map((reservation) => (
                <div
                  key={reservation.id}
                  className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {reservation.customer?.name}{' '}
                      <span className="font-normal text-gray-500 dark:text-gray-400">
                        ({reservation.customer?.email})
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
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
                        onClick={() => handleCancelClick(reservation)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <Pagination meta={data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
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

export default AdminReservationsPage;
