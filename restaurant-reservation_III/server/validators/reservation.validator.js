const { body, param } = require('express-validator');
const { TIME_REGEX } = require('../utils/reservation.util');

/**
 * Note: no `endTime` and no `table` field here — both are derived
 * automatically by the service (fixed 90-minute duration, smallest
 * suitable available table). The client only supplies what a human
 * actually decides: when, and for how many people.
 */
const createReservationValidator = [
  body('reservationDate')
    .notEmpty()
    .withMessage('Reservation date is required')
    .isISO8601()
    .withMessage('Reservation date must be a valid date (YYYY-MM-DD)'),

  body('startTime')
    .notEmpty()
    .withMessage('Start time is required')
    .matches(TIME_REGEX)
    .withMessage('Start time must be in 24-hour "HH:mm" format'),

  body('guestCount')
    .notEmpty()
    .withMessage('Guest count is required')
    .isInt({ min: 1, max: 50 })
    .withMessage('Guest count must be between 1 and 50')
    .toInt(),
];

const cancelReservationValidator = [
  param('id').isMongoId().withMessage('Invalid reservation id'),
];

module.exports = { createReservationValidator, cancelReservationValidator };
