const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const reservationService = require('../services/reservation.service');

/**
 * @route   POST /api/reservations
 * @desc    Book a reservation. Table is auto-assigned (smallest
 *          suitable table with no conflicting booking); endTime is
 *          derived from the fixed 90-minute duration.
 * @access  Private
 */
const bookReservation = asyncHandler(async (req, res) => {
  const { reservationDate, startTime, guestCount } = req.body;

  const reservation = await reservationService.createReservation(req.user.id, {
    reservationDate,
    startTime,
    guestCount,
  });

  new ApiResponse(201, { reservation }, 'Reservation booked successfully').send(res);
});

/**
 * @route   GET /api/reservations/my
 * @desc    List the current user's own reservations
 * @access  Private
 */
const getMyReservations = asyncHandler(async (req, res) => {
  const reservations = await reservationService.listMyReservations(req.user.id);

  new ApiResponse(
    200,
    { reservations, count: reservations.length },
    'Reservations retrieved successfully'
  ).send(res);
});

/**
 * @route   DELETE /api/reservations/:id
 * @desc    Cancel a reservation (sets status to "cancelled" — the
 *          record is kept, not hard-deleted, so history is preserved)
 * @access  Private (owning customer or admin)
 */
const cancelReservation = asyncHandler(async (req, res) => {
  const reservation = await reservationService.cancelReservation(req.params.id, req.user);

  new ApiResponse(200, { reservation }, 'Reservation cancelled successfully').send(res);
});

module.exports = { bookReservation, getMyReservations, cancelReservation };
