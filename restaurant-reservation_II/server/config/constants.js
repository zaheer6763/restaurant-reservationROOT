/**
 * App-wide constants. Kept centralized so string literals for roles,
 * statuses, etc. are never hardcoded/duplicated across the codebase.
 * Actual values will be filled in as each domain is implemented.
 */

const ROLES = Object.freeze({
  ADMIN: 'admin',
  CUSTOMER: 'customer',
});

const TABLE_STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
});

/**
 * Reservation lifecycle. Only PENDING is ever set automatically (by the
 * model default) in this phase — transitions between these statuses are
 * business logic that belongs to a later phase (booking/cancellation flow).
 */
const RESERVATION_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
});

const COOKIE_NAME = 'token';

const COOKIE_OPTIONS = Object.freeze({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
});

module.exports = { ROLES, TABLE_STATUS, RESERVATION_STATUS, COOKIE_NAME, COOKIE_OPTIONS };
