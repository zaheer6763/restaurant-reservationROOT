const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const env = require('../config/env');

/**
 * Normalizes known error types (Mongoose, JWT, Zod, etc.) into ApiError
 * so the response shape is always consistent.
 */
const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  // Mongoose validation errors
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return ApiError.badRequest('Validation failed', errors);
  }

  // Mongoose invalid ObjectId / cast errors
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for field "${err.path}"`);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return ApiError.conflict(
      field ? `${field} already exists` : 'Duplicate value violates a unique constraint'
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return ApiError.unauthorized('Invalid authentication token');
  }
  if (err.name === 'TokenExpiredError') {
    return ApiError.unauthorized('Authentication token has expired');
  }

  // Zod validation errors (in case they slip past the validate middleware)
  if (err.name === 'ZodError') {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return ApiError.badRequest('Validation failed', errors);
  }

  // Fallback: unexpected/programmer error
  return ApiError.internal(
    env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
    [],
    false
  );
};

// eslint-disable-next-line no-unused-vars
const globalErrorHandler = (err, req, res, next) => {
  const apiError = normalizeError(err);

  const logPayload = {
    method: req.method,
    path: req.originalUrl,
    statusCode: apiError.statusCode,
    message: apiError.message,
  };

  if (apiError.statusCode >= 500) {
    logger.error(`${JSON.stringify(logPayload)}\n${err.stack}`);
  } else {
    logger.warn(JSON.stringify(logPayload));
  }

  res.status(apiError.statusCode).json({
    success: false,
    statusCode: apiError.statusCode,
    message: apiError.message,
    errors: apiError.errors,
    ...(env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

module.exports = globalErrorHandler;
