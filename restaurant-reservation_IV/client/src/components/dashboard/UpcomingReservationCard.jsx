import { Link } from 'react-router-dom';
import StatusBadge from '@components/reservations/StatusBadge';
import { formatReservationDate } from '@utils/reservationHelpers';

/**
 * Highlights the single soonest upcoming reservation. Handles its own
 * empty state (no upcoming bookings) with a call-to-action to book one.
 */
const UpcomingReservationCard = ({ reservation }) => (
  <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Upcoming Reservation</h3>

    {reservation ? (
      <div className="mt-2">
        <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {formatReservationDate(reservation.reservationDate)}
        </p>
        <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
          {reservation.startTime}–{reservation.endTime} · Table{' '}
          {reservation.table?.tableNumber} · {reservation.guestCount} guest
          {reservation.guestCount > 1 ? 's' : ''}
        </p>
        <div className="mt-3">
          <StatusBadge status={reservation.status} />
        </div>
      </div>
    ) : (
      <div className="mt-2">
        <p className="text-sm text-gray-500 dark:text-gray-400">You have no upcoming reservations.</p>
        <Link
          to="/book"
          className="mt-3 inline-block text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
        >
          Book one now →
        </Link>
      </div>
    )}
  </div>
);

export default UpcomingReservationCard;
