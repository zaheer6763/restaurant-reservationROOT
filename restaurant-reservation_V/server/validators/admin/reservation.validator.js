const { body, param, query } = require('express-validator');
const { RESERVATION_STATUS } = require('../../config/constants');

const commonListFilters = [
  query('date').optional().isISO8601().withMessage('date must be a valid date (YYYY-MM-DD)'),
  query('status')
    .optional()
    .isIn(Object.values(RESERVATION_STATUS))
    .withMessage('Invalid status filter'),
  query('search').optional().trim().isLength({ max: 100 }).withMessage('Search term too long'),
];

const listReservationsValidator = [
  ...commonListFilters,
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
  query('sortBy')
    .optional()
    .isIn(['reservationDate', 'status', 'guestCount', 'createdAt'])
    .withMessage('Invalid sortBy field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('sortOrder must be asc or desc'),
];

const exportReservationsValidator = commonListFilters;

const updateReservationValidator = [
  param('id').isMongoId().withMessage('Invalid reservation id'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(RESERVATION_STATUS))
    .withMessage('Invalid status'),
];

const reservationIdValidator = [param('id').isMongoId().withMessage('Invalid reservation id')];

module.exports = {
  listReservationsValidator,
  exportReservationsValidator,
  updateReservationValidator,
  reservationIdValidator,
};
