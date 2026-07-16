const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const reservationService = require('../../services/reservation.service');

/**
 * @route   GET /api/admin/reservations
 * @desc    List all reservations across all customers, optionally
 *          filtered by date, status, and/or a customer name/email or
 *          table-number search term
 * @access  Private (admin)
 */
const listReservations = asyncHandler(async (req, res) => {
  const { date, status, search } = req.query;

  const reservations = await reservationService.adminListReservations({ date, status, search });

  new ApiResponse(
    200,
    { reservations, count: reservations.length },
    'Reservations retrieved successfully'
  ).send(res);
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

module.exports = { listReservations, updateReservation, cancelReservation };
