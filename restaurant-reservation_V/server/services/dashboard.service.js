const Table = require('../models/table.model');
const Reservation = require('../models/reservation.model');
const { TABLE_STATUS, RESERVATION_STATUS } = require('../config/constants');
const { normalizeDateOnly, formatTimeUTC } = require('../utils/reservation.util');

const ACTIVE_STATUSES = [RESERVATION_STATUS.PENDING, RESERVATION_STATUS.CONFIRMED];

/**
 * Six numbers for the admin dashboard cards. Each is defined precisely
 * below since "upcoming" / "occupied" etc. are judgment calls without
 * an explicit spec definition:
 *
 * - todaysReservations: booked for today, not cancelled (includes
 *   ones already completed today — still "today's reservations").
 * - upcomingReservations: active (pending/confirmed) reservations
 *   anywhere in the future, today or later, whose slot hasn't ended yet.
 * - cancelledReservations: all-time count of status === cancelled.
 * - availableTables / occupiedTables: a real-time floor snapshot —
 *   of ACTIVE tables only, "occupied" means a pending/confirmed
 *   reservation today whose [startTime, endTime) window contains this
 *   exact moment; every other active table counts as available.
 *   INACTIVE tables are deliberately excluded from both counts (they're
 *   off the floor entirely, not "available").
 * - totalReservations: all-time count, every status.
 */
const getAdminStats = async () => {
  const now = new Date();
  const today = normalizeDateOnly(now);
  const nowTime = formatTimeUTC(now);

  const [
    totalReservations,
    todaysReservations,
    cancelledReservations,
    upcomingReservations,
    activeTables,
    todaysActiveReservations,
  ] = await Promise.all([
    Reservation.countDocuments({}),
    Reservation.countDocuments({
      reservationDate: today,
      status: { $ne: RESERVATION_STATUS.CANCELLED },
    }),
    Reservation.countDocuments({ status: RESERVATION_STATUS.CANCELLED }),
    Reservation.countDocuments({
      status: { $in: ACTIVE_STATUSES },
      $or: [
        { reservationDate: { $gt: today } },
        { reservationDate: today, endTime: { $gt: nowTime } },
      ],
    }),
    Table.find({ status: TABLE_STATUS.ACTIVE }).select('_id'),
    Reservation.find({ reservationDate: today, status: { $in: ACTIVE_STATUSES } }).select(
      'table startTime endTime'
    ),
  ]);

  const occupiedTableIds = new Set(
    todaysActiveReservations
      .filter((r) => r.startTime <= nowTime && nowTime < r.endTime)
      .map((r) => r.table.toString())
  );

  const occupiedTables = activeTables.filter((t) => occupiedTableIds.has(t.id)).length;
  const availableTables = activeTables.length - occupiedTables;

  return {
    todaysReservations,
    upcomingReservations,
    cancelledReservations,
    availableTables,
    occupiedTables,
    totalReservations,
  };
};

module.exports = { getAdminStats };
