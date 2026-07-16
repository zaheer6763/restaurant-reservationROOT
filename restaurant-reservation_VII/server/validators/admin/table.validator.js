const { body, param } = require('express-validator');
const { TABLE_STATUS } = require('../../config/constants');

const createTableValidator = [
  body('tableNumber')
    .notEmpty()
    .withMessage('Table number is required')
    .isInt({ min: 1 })
    .withMessage('Table number must be a positive integer')
    .toInt(),

  body('capacity')
    .notEmpty()
    .withMessage('Capacity is required')
    .isInt({ min: 1, max: 50 })
    .withMessage('Capacity must be between 1 and 50')
    .toInt(),

  body('status')
    .optional()
    .isIn(Object.values(TABLE_STATUS))
    .withMessage('Status must be "active" or "inactive"'),
];

const updateTableValidator = [
  param('id').isMongoId().withMessage('Invalid table id'),

  body('tableNumber')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Table number must be a positive integer')
    .toInt(),

  body('capacity')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Capacity must be between 1 and 50')
    .toInt(),

  body('status')
    .optional()
    .isIn(Object.values(TABLE_STATUS))
    .withMessage('Status must be "active" or "inactive"'),
];

const tableIdValidator = [param('id').isMongoId().withMessage('Invalid table id')];

module.exports = { createTableValidator, updateTableValidator, tableIdValidator };
