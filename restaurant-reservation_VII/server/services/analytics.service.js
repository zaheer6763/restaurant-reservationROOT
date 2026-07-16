const Table = require('../models/table.model');
const Reservation = require('../models/reservation.model');
const { TABLE_STATUS, RESERVATION_STATUS } = require('../config/constants');
const { normalizeDateOnly, formatTimeUTC } = require('../utils/reservation.util');

const ACTIVE_STATUSES = [RESERVATION_STATUS.PENDING, RESERVATION_STATUS.CONFIRMED];

/**
 * Current occupancy: of all ACTIVE tables, what percentage have a
 * reservation covering this exact moment. Same "right now" definition
 * as the dashboard's occupied/available cards (services/dashboard.service.js)
 * — kept as a single source of truth for that concept.
 */
const getOccupancyPercentage = async () => {
  const now = new Date();
  const today = normalizeDateOnly(now);
  const nowTime = formatTimeUTC(now);

  const [activeTables, todaysActiveReservations] = await Promise.all([
    Table.find({ status: TABLE_STATUS.ACTIVE }).select('_id'),
    Reservation.find({ reservationDate: today, status: { $in: ACTIVE_STATUSES } }).select(
      'table startTime endTime'
    ),
  ]);

  if (activeTables.length === 0) {
    return { occupancyPercentage: 0, activeTables: 0, occupiedTables: 0 };
  }

  const occupiedTableIds = new Set(
    todaysActiveReservations
      .filter((r) => r.startTime <= nowTime && nowTime < r.endTime)
      .map((r) => r.table.toString())
  );

  const occupiedTables = activeTables.filter((t) => occupiedTableIds.has(t.id)).length;

  return {
    occupancyPercentage: Math.round((occupiedTables / activeTables.length) * 100),
    activeTables: activeTables.length,
    occupiedTables,
  };
};

/**
 * Reservation counts per day for the last `days` days (including
 * today), for a trend chart. Cancelled reservations are excluded —
 * the trend is meant to show booking volume, not noise from bookings
 * that never happened. Days with zero reservations are included
 * explicitly (not just omitted) so the chart has a continuous x-axis.
 */
const getReservationTrends = async (days = 7) => {
  const today = normalizeDateOnly(new Date());
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const results = await Reservation.aggregate([
    {
      $match: {
        reservationDate: { $gte: start, $lte: today },
        status: { $ne: RESERVATION_STATUS.CANCELLED },
      },
    },
    { $group: { _id: '$reservationDate', count: { $sum: 1 } } },
  ]);

  const countByDate = new Map(results.map((r) => [r._id.toISOString(), r.count]));

  const trend = [];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + i);
    trend.push({
      date: date.toISOString().split('T')[0],
      count: countByDate.get(date.toISOString()) || 0,
    });
  }

  return trend;
};

module.exports = { getOccupancyPercentage, getReservationTrends };
