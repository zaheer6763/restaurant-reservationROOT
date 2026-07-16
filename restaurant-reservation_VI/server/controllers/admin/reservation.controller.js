const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const reservationService = require('../../services/reservation.service');
const { toCsv } = require('../../utils/csv');

/**
 * @route   GET /api/admin/reservations
 * @desc    List all reservations across all customers. Supports
 *          filtering (date, status, search), sorting (sortBy,
 *          sortOrder), and pagination (page, limit).
 * @access  Private (admin)
 */
const listReservations = asyncHandler(async (req, res) => {
  const { date, status, search, page, limit, sortBy, sortOrder } = req.query;

  const { reservations, meta } = await reservationService.adminListReservations({
    date,
    status,
    search,
    page,
    limit,
    sortBy,
    sortOrder,
  });

  new ApiResponse(200, { reservations }, 'Reservations retrieved successfully', meta).send(res);
});

/**
 * @route   PATCH /api/admin/reservations/:id
 * @desc    Update a reservation's status (confirm / complete / cancel)
 * @access  Private (admin)
 */
const updateReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.adminUpdateReservationStatus(
    req.params.id,
    req.body.status
  );

  new ApiResponse(200, { reservation }, 'Reservation updated successfully').send(res);
});

/**
 * @route   DELETE /api/admin/reservations/:id
 * @desc    Cancel a reservation as an admin (reuses the same
 *          cancellation rules/service as the customer-facing route)
 * @access  Private (admin)
 */
const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.cancelReservation(req.params.id, req.user);

  new ApiResponse(200, { reservation }, 'Reservation cancelled successfully').send(res);
});

/**
 * @route   GET /api/admin/reservations/export
 * @desc    CSV export of every reservation matching the given filters
 *          (same date/status/search params as the list endpoint) —
 *          unpaginated, since an export should contain everything the
 *          current filters match, not just one page of it.
 * @access  Private (admin)
 */
const exportReservations = asyncHandler(async (req, res) => {
  const { date, status, search } = req.query;

  const reservations = await reservationService.getReservationsForExport({
    date,
    status,
    search,
  });

  if (reservations.length > 5000) {
    // Guardrail: this builds the whole CSV in memory. Fine at
    // single-restaurant scale; if this ever needs to export tens of
    // thousands of rows, switch to a streaming CSV writer instead.
    throw ApiError.badRequest(
      'Too many reservations to export at once — narrow the filters first'
    );
  }

  const csv = toCsv(reservations, [
    { key: 'id', header: 'Reservation ID' },
    { header: 'Customer Name', value: (r) => r.customer?.name },
    { header: 'Customer Email', value: (r) => r.customer?.email },
    { header: 'Table Number', value: (r) => r.table?.tableNumber },
    {
      header: 'Date',
      value: (r) => new Date(r.reservationDate).toISOString().split('T')[0],
    },
    { key: 'startTime', header: 'Start Time' },
    { key: 'endTime', header: 'End Time' },
    { key: 'guestCount', header: 'Guests' },
    { key: 'status', header: 'Status' },
    { header: 'Booked At', value: (r) => new Date(r.createdAt).toISOString() },
  ]);

  const filename = `reservations-export-${new Date().toISOString().split('T')[0]}.csv`;

  res.status(200);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

module.exports = { listReservations, updateReservation, cancelReservation, exportReservations };
