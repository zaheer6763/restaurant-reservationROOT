import { useAuth } from '@hooks/useAuth';
import { useMyReservations } from '@hooks/useReservations';
import UpcomingReservationCard from '@components/dashboard/UpcomingReservationCard';
import StatCard from '@components/dashboard/StatCard';
import BookNewReservationCard from '@components/dashboard/BookNewReservationCard';
import Skeleton from '@components/ui/Skeleton';
import {
  getNextUpcomingReservation,
  isPastReservation,
  isCancelledReservation,
} from '@utils/reservationHelpers';

const DashboardPage = () => {
  const { user } = useAuth();
  const { data: reservations, isLoading, isError } = useMyReservations();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
        Couldn&apos;t load your dashboard right now. Please try refreshing the page.
      </p>
    );
  }

  const upcoming = getNextUpcomingReservation(reservations);
  const pastCount = reservations.filter(isPastReservation).length;
  const cancelledCount = reservations.filter(isCancelledReservation).length;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Welcome back, {user?.name}</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Here&apos;s what&apos;s happening with your reservations.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <UpcomingReservationCard reservation={upcoming} />
        <StatCard label="Past Reservations" count={pastCount} linkTo="/reservations" />
        <StatCard label="Cancelled Reservations" count={cancelledCount} linkTo="/reservations" />
        <BookNewReservationCard />
      </div>
    </div>
  );
};

export default DashboardPage;
