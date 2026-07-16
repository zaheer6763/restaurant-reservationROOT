const { query } = require('express-validator');

const overviewValidator = [
  query('days')
    .optional()
    .isInt({ min: 1, max: 90 })
    .withMessage('days must be between 1 and 90')
    .toInt(),
];

module.exports = { overviewValidator };
