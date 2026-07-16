const { body, param, query } = require('express-validator');
const { RESERVATION_STATUS } = require('../../config/constants');

const listReservationsValidator = [
  query('date').optional().isISO8601().withMessage('date must be a valid date (YYYY-MM-DD)'),
  query('status')
    .optional()
    .isIn(Object.values(RESERVATION_STATUS))
    .withMessage('Invalid status filter'),
  query('search').optional().trim().isLength({ max: 100 }).withMessage('Search term too long'),
];

const updateReservationValidator = [
  param('id').isMongoId().withMessage('Invalid reservation id'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(RESERVATION_STATUS))
    .withMessage('Invalid status'),
];

const reservationIdValidator = [param('id').isMongoId().withMessage('Invalid reservation id')];

module.exports = { listReservationsValidator, updateReservationValidator, reservationIdValidator };
