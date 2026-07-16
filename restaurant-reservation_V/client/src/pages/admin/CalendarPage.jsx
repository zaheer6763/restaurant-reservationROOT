import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAdminReservations } from '@hooks/useAdminReservations';
import MonthCalendar from '@components/admin/MonthCalendar';
import Skeleton from '@components/ui/Skeleton';
import Button from '@components/ui/Button';

const MONTH_LABEL = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * Shows reservation volume across a month at a glance. Pulls a broad,
 * unfiltered page of reservations (limit: 1000) rather than paging
 * through — reasonable at single-restaurant scale, and much simpler
 * than teaching the backend a date-range query just for this view.
 * Clicking a day jumps to the Reservations page pre-filtered to it.
 */
const AdminCalendarPage = () => {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  });

  const { data, isLoading, isError } = useAdminReservations({ page: 1, limit: 1000 });

  const countsByDate = useMemo(() => {
    const map = new Map();
    if (!data?.reservations) return map;
    data.reservations.forEach((r) => {
      if (r.status === 'cancelled') return; // calendar shows active booking volume
      const dateStr = new Date(r.reservationDate).toISOString().split('T')[0];
      map.set(dateStr, (map.get(dateStr) || 0) + 1);
    });
    return map;
  }, [data]);

  const goToMonth = (delta) => {
    setCursor((prev) => {
      let month = prev.month + delta;
      let year = prev.year;
      if (month < 0) {
        month = 11;
        year -= 1;
      } else if (month > 11) {
        month = 0;
        year += 1;
      }
      return { year, month };
    });
  };

  const handleDayClick = (dateStr) => {
    navigate(`/admin/reservations?date=${dateStr}`);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Calendar</h1>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => goToMonth(-1)}>
            ← Previous
          </Button>
          <span className="min-w-36 text-center text-sm font-medium text-gray-700 dark:text-gray-300">
            {MONTH_LABEL.format(new Date(Date.UTC(cursor.year, cursor.month, 1)))}
          </span>
          <Button variant="secondary" onClick={() => goToMonth(1)}>
            Next →
          </Button>
        </div>
      </div>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Click a day with bookings to see the full list. Cancelled reservations aren&apos;t
        counted.
      </p>

      <div className="mt-6">
        {isLoading && <Skeleton className="h-96 w-full" />}

        {isError && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Couldn&apos;t load the calendar right now. Please try refreshing the page.
          </p>
        )}

        {!isLoading && !isError && (
          <MonthCalendar
            year={cursor.year}
            month={cursor.month}
            countsByDate={countsByDate}
            onDayClick={handleDayClick}
          />
        )}
      </div>
    </div>
  );
};

export default AdminCalendarPage;
