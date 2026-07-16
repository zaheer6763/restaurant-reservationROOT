import { useAuth } from '@hooks/useAuth';
import { useAdminStats } from '@hooks/useAdminStats';
import StatCard from '@components/dashboard/StatCard';
import Skeleton from '@components/ui/Skeleton';

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const { data: stats, isLoading, isError } = useAdminStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          // eslint-disable-next-line react/no-array-index-key
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
        Couldn&apos;t load dashboard stats right now. Please try refreshing the page.
      </p>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Welcome back, {user?.name}</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        A live snapshot of today&apos;s floor. Refreshes automatically every 30 seconds.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Today's Reservations" count={stats.todaysReservations} linkTo="/admin/reservations" />
        <StatCard label="Upcoming Reservations" count={stats.upcomingReservations} linkTo="/admin/reservations" />
        <StatCard label="Cancelled Reservations" count={stats.cancelledReservations} linkTo="/admin/reservations" />
        <StatCard label="Available Tables" count={stats.availableTables} linkTo="/admin/tables" />
        <StatCard label="Occupied Tables" count={stats.occupiedTables} linkTo="/admin/tables" />
        <StatCard label="Total Reservations" count={stats.totalReservations} linkTo="/admin/reservations" />
      </div>
    </div>
  );
};

export default AdminDashboardPage;
