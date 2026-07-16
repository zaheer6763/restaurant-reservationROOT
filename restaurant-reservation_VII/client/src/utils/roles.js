/**
 * Mirrors server/config/constants.js ROLES. Kept as string literals
 * here (rather than importing across the client/server boundary)
 * since the frontend and backend are separate deployable apps.
 */
export const ROLES = Object.freeze({
  ADMIN: 'admin',
  CUSTOMER: 'customer',
});
