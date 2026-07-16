/**
 * Classifies reservations for the dashboard cards. There's no
 * automatic "completed" status transition on the backend (Phase 3
 * only ever sets pending/cancelled), so "past" here is derived from
 * the reservation's actual end time having elapsed — not from the
 * stored status. A reservation is exactly one of: cancelled, past, or
 * upcoming.
 *
 * reservationDate comes back from the API as UTC midnight for that
 * calendar day (see server/utils/reservation.util.js normalizeDateOnly),
 * so end-of-slot is computed by adding endTime's hours/minutes in UTC.
 */

const endDateTime = (reservation) => {
  const [hours, minutes] = reservation.endTime.split(':').map(Number);
  const date = new Date(reservation.reservationDate);
  date.setUTCHours(hours, minutes, 0, 0);
  return date;
};

export const isCancelledReservation = (reservation) => reservation.status === 'cancelled';

export const isPastReservation = (reservation) => {
  if (isCancelledReservation(reservation)) return false;
  return endDateTime(reservation).getTime() < Date.now();
};

export const isUpcomingReservation = (reservation) =>
  !isCancelledReservation(reservation) && !isPastReservation(reservation);

/**
 * The single soonest upcoming reservation, or null if there isn't one
 * — used for the Dashboard's "Upcoming Reservation" highlight card.
 */
export const getNextUpcomingReservation = (reservations) => {
  const upcoming = reservations.filter(isUpcomingReservation);
  if (upcoming.length === 0) return null;

  return upcoming.sort((a, b) => {
    const dateDiff = new Date(a.reservationDate) - new Date(b.reservationDate);
    if (dateDiff !== 0) return dateDiff;
    return a.startTime.localeCompare(b.startTime);
  })[0];
};

/**
 * Human-readable date, rendered in UTC to match how reservationDate is
 * stored — otherwise a user west of UTC would see every reservation
 * displayed one calendar day earlier than what they booked.
 */
export const formatReservationDate = (dateInput) =>
  new Date(dateInput).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * A reservation can be cancelled by its owner only while it's still
 * pending/confirmed and in the future — mirrors the backend's own
 * rejection rules (already-cancelled/completed) plus the client-only
 * convenience of hiding the button for reservations that have already
 * passed (still cancellable server-side, but there'd be nothing to
 * cancel it *for* at that point).
 */
export const isCancellable = (reservation) =>
  (reservation.status === 'pending' || reservation.status === 'confirmed') &&
  !isPastReservation(reservation);
