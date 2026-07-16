const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Runs after an express-validator validation chain array. Collects any
 * accumulated errors and forwards them as a single ApiError so the
 * response shape matches every other error in the app (see
 * middlewares/errorHandler.js).
 *
 * Usage: router.post('/register', registerValidator, handleValidation, controller.register)
 */
const handleValidation = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(ApiError.badRequest('Validation failed', errors));
  }

  return next();
};

module.exports = handleValidation;
