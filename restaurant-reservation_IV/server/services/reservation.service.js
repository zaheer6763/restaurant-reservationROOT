const Table = require('../models/table.model');
const Reservation = require('../models/reservation.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const { TABLE_STATUS, RESERVATION_STATUS, ROLES } = require('../config/constants');
const {
  computeEndTime,
  normalizeDateOnly,
  isOverlapping,
  isPastDateTime,
} = require('../utils/reservation.util');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

// A cancelled/completed reservation no longer holds its table or time
// slot, so only these statuses count as "occupying" a slot for
// conflict-checking purposes.
const ACTIVE_STATUSES = [RESERVATION_STATUS.PENDING, RESERVATION_STATUS.CONFIRMED];

/**
 * Does this customer already have a non-cancelled reservation (on any
 * table) that overlaps the requested time slot?
 *
 * This is "prevent double bookings" — one person holding two
 * simultaneous reservations — kept distinct from table-level overlap
 * prevention (findAvailableTable below), which is "prevent overlapping
 * reservations" on the same table.
 */
const customerHasOverlap = async (customerId, reservationDate, startTime, endTime) => {
  const existing = await Reservation.find({
    customer: customerId,
    reservationDate,
    status: { $in: ACTIVE_STATUSES },
  }).select('startTime endTime');

  return existing.some((r) => isOverlapping(r.startTime, r.endTime, startTime, endTime));
};

/**
 * Finds the smallest ACTIVE table whose capacity covers guestCount and
 * that has no conflicting reservation for the requested slot.
 * Returns null if no such table exists.
 */
const findAvailableTable = async (reservationDate, startTime, endTime, guestCount) => {
  const candidateTables = await Table.find({
    status: TABLE_STATUS.ACTIVE,
    capacity: { $gte: guestCount },
  }).sort({ capacity: 1 }); // smallest suitable table first

  if (candidateTables.length === 0) return null;

  const candidateIds = candidateTables.map((t) => t.id);

  const conflictingReservations = await Reservation.find({
    table: { $in: candidateIds },
    reservationDate,
    status: { $in: ACTIVE_STATUSES },
  }).select('table startTime endTime');

  const busyTableIds = new Set();
  conflictingReservations.forEach((r) => {
    if (isOverlapping(r.startTime, r.endTime, startTime, endTime)) {
      busyTableIds.add(r.table.toString());
    }
  });

  return candidateTables.find((table) => !busyTableIds.has(table.id)) || null;
};

/**
 * Books a reservation for the given customer, auto-assigning the
 * smallest suitable free table. Throws ApiError for every rejection
 * case described in the spec (invalid time, past booking, no
 * availability, double booking).
 */
const createReservation = async (customerId, { reservationDate, startTime, guestCount }) => {
  const normalizedDate = normalizeDateOnly(reservationDate);
  if (!normalizedDate) {
    throw ApiError.badRequest('Invalid reservation date');
  }

  const endTime = computeEndTime(startTime);
  if (!endTime) {
    throw ApiError.badRequest(
      'A 90-minute reservation starting this late would run past midnight — please choose an earlier start time'
    );
  }

  if (isPastDateTime(normalizedDate, startTime)) {
    throw ApiError.badRequest('Cannot book a reservation in the past');
  }

  const hasOwnConflict = await customerHasOverlap(customerId, normalizedDate, startTime, endTime);
  if (hasOwnConflict) {
    throw ApiError.conflict('You already have a reservation that overlaps with this time');
  }

  const table = await findAvailableTable(normalizedDate, startTime, endTime, guestCount);
  if (!table) {
    throw ApiError.conflict(
      'No tables are available for the selected date, time, and party size'
    );
  }

  // NOTE — concurrency: the availability check above and this create()
  // are two separate operations, not one atomic transaction. Two
  // requests for the same table/slot arriving within milliseconds of
  // each other could both pass findAvailableTable() before either has
  // written its reservation, resulting in a double-booked table. Low
  // probability for a single-restaurant app at this scale, but if this
  // ever needs to be bulletproof under real concurrent load, wrap this
  // in a MongoDB transaction (session.withTransaction) or add a unique
  // compound index that the DB itself enforces.
  const reservation = await Reservation.create({
    customer: customerId,
    table: table.id,
    reservationDate: normalizedDate,
    startTime,
    endTime,
    guestCount,
    status: RESERVATION_STATUS.PENDING,
  });

  return reservation.populate('table');
};

/**
 * All reservations belonging to a given customer, most recent first.
 */
const listMyReservations = async (customerId) => {
  return Reservation.find({ customer: customerId })
    .sort({ reservationDate: -1, startTime: -1 })
    .populate('table');
};

/**
 * Cancels a reservation (soft delete via status, not a hard delete —
 * preserves history for the customer/admin to look back on). The
 * owning customer or any admin may cancel; anyone else is forbidden.
 */
const cancelReservation = async (reservationId, requestingUser) => {
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) {
    throw ApiError.notFound('Reservation not found');
  }

  const isOwner = reservation.customer.toString() === requestingUser.id;
  const isAdmin = requestingUser.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) {
    throw ApiError.forbidden('You do not have permission to cancel this reservation');
  }

  if (reservation.status === RESERVATION_STATUS.CANCELLED) {
    throw ApiError.conflict('This reservation is already cancelled');
  }
  if (reservation.status === RESERVATION_STATUS.COMPLETED) {
    throw ApiError.conflict('A completed reservation cannot be cancelled');
  }

  reservation.status = RESERVATION_STATUS.CANCELLED;
  await reservation.save();

  return reservation;
};

/**
 * Valid admin status transitions. Both `cancelled` and `completed` are
 * terminal — an admin can't "un-cancel" or revert a completed booking
 * by changing status; that would need a fresh reservation. `pending`
 * is also not a valid target from anywhere, since it's the model's
 * default on creation, not something to transition back into.
 */
const VALID_STATUS_TRANSITIONS = {
  [RESERVATION_STATUS.PENDING]: [RESERVATION_STATUS.CONFIRMED, RESERVATION_STATUS.CANCELLED, RESERVATION_STATUS.COMPLETED],
  [RESERVATION_STATUS.CONFIRMED]: [RESERVATION_STATUS.COMPLETED, RESERVATION_STATUS.CANCELLED],
  [RESERVATION_STATUS.CANCELLED]: [],
  [RESERVATION_STATUS.COMPLETED]: [],
};

/**
 * Builds the Mongo filter object shared by adminListReservations and
 * the CSV export (both need identical date/status/search filtering,
 * so this is the one place that logic lives).
 *
 *  - date: exact calendar day (reservationDate)
 *  - status: exact status match
 *  - search: matches against customer name/email, OR an exact table
 *    number if the search string parses as a number
 *
 * Two-step search (find matching users first, then filter reservations
 * by those ids) because MongoDB can't filter on a populated field's
 * data directly without an aggregation pipeline — this is simpler and
 * plenty fast at the scale a single-restaurant admin panel needs.
 */
const buildAdminReservationFilter = async ({ date, status, search } = {}) => {
  const query = {};

  if (date) {
    const normalizedDate = normalizeDateOnly(date);
    if (!normalizedDate) {
      throw ApiError.badRequest('Invalid date filter');
    }
    query.reservationDate = normalizedDate;
  }

  if (status) {
    query.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({ $or: [{ name: regex }, { email: regex }] }).select(
      '_id'
    );
    const orClauses = [{ customer: { $in: matchingUsers.map((u) => u.id) } }];

    const asTableNumber = Number(search);
    if (!Number.isNaN(asTableNumber)) {
      const matchingTables = await Table.find({ tableNumber: asTableNumber }).select('_id');
      orClauses.push({ table: { $in: matchingTables.map((t) => t.id) } });
    }

    query.$or = orClauses;
  }

  return query;
};

// Only fields that exist directly on the Reservation document — sorting
// by a populated ref's property (e.g. table number) would need an
// aggregation pipeline, which isn't worth the complexity at this scale.
const SORTABLE_FIELDS = ['reservationDate', 'status', 'guestCount', 'createdAt'];

/**
 * All reservations across all customers, with optional filters, sort,
 * and pagination. Returns { reservations, meta } — meta matches the
 * shape utils/pagination.js's buildPaginationMeta produces.
 */
const adminListReservations = async ({
  date,
  status,
  search,
  page = 1,
  limit = 20,
  sortBy = 'reservationDate',
  sortOrder = 'desc',
} = {}) => {
  const query = await buildAdminReservationFilter({ date, status, search });

  const sortField = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'reservationDate';
  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  // Secondary sort by startTime keeps same-day reservations in a
  // sensible chronological order regardless of the primary sort field.
  const sort =
    sortField === 'reservationDate'
      ? { reservationDate: sortDirection, startTime: sortDirection }
      : { [sortField]: sortDirection };

  const total = await Reservation.countDocuments(query);
  const { skip, limit: pageLimit } = getPagination({ page, limit });

  const reservations = await Reservation.find(query)
    .sort(sort)
    .skip(skip)
    .limit(pageLimit)
    .populate('table')
    .populate('customer', 'name email');

  return { reservations, meta: buildPaginationMeta({ page, limit, total }) };
};

/**
 * Every reservation matching the given filters, unpaginated — for CSV
 * export, where the whole filtered set needs to end up in one file,
 * not one page of it.
 */
const getReservationsForExport = async ({ date, status, search } = {}) => {
  const query = await buildAdminReservationFilter({ date, status, search });

  return Reservation.find(query)
    .sort({ reservationDate: -1, startTime: -1 })
    .populate('table')
    .populate('customer', 'name email');
};

/**
 * Admin-driven status change (confirm / complete / cancel via a single
 * endpoint) — distinct from cancelReservation, which is specifically
 * the customer-facing cancel action (also usable by an admin, but
 * without the transition-table/terminal-state rules this enforces).
 */
const adminUpdateReservationStatus = async (reservationId, newStatus) => {
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) {
    throw ApiError.notFound('Reservation not found');
  }

  const allowedNext = VALID_STATUS_TRANSITIONS[reservation.status] || [];
  if (!allowedNext.includes(newStatus)) {
    throw ApiError.conflict(
      `Cannot change a "${reservation.status}" reservation to "${newStatus}"`
    );
  }

  reservation.status = newStatus;
  await reservation.save();

  return reservation.populate([{ path: 'table' }, { path: 'customer', select: 'name email' }]);
};

module.exports = {
  createReservation,
  listMyReservations,
  cancelReservation,
  adminListReservations,
  adminUpdateReservationStatus,
  getReservationsForExport,
};
