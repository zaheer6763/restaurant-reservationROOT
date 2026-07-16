const { query } = require('express-validator');
const { ROLES } = require('../../config/constants');

const listUsersValidator = [
  query('search').optional().trim().isLength({ max: 100 }).withMessage('Search term too long'),
  query('role').optional().isIn(Object.values(ROLES)).withMessage('Invalid role filter'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),
];

module.exports = { listUsersValidator };
