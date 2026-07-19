const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * General-purpose API rate limiter (applied globally in app.js).
 */
const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

/**
 * Stricter limiter for sensitive auth endpoints (login/register) to
 * mitigate brute-force and credential-stuffing attempts.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});

/**
 * Stricter limiter specifically for booking creation — the general
 * apiLimiter is generous enough for normal browsing/listing traffic,
 * but the reservation engine is the one endpoint where rapid repeated
 * requests could actually cause harm (spamming bookings to squat every
 * table, or hammering the "no availability" path). Scoped separately
 * so it doesn't affect any other endpoint's allowance.
 */
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many booking attempts, please try again later.',
  },
});

module.exports = { apiLimiter, authLimiter, bookingLimiter };
