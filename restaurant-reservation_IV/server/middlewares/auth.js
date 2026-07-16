const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const { COOKIE_NAME } = require('../config/constants');
const User = require('../models/user.model');

/**
 * Extracts the token from either the httpOnly cookie (primary — set by
 * login/register) or an `Authorization: Bearer <token>` header
 * (secondary — useful for API clients/Postman that can't hold cookies).
 */
const extractToken = (req) => {
  if (req.cookies?.[COOKIE_NAME]) return req.cookies[COOKIE_NAME];

  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.split(' ')[1];

  return null;
};

/**
 * Verifies the JWT and attaches the authenticated user to req.user.
 * Re-fetches the user from the DB (rather than trusting the token
 * payload alone) so a deleted/deactivated account is rejected
 * immediately rather than staying valid until token expiry.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw ApiError.unauthorized('You are not logged in. Please log in to continue.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired session. Please log in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw ApiError.unauthorized('The user belonging to this session no longer exists.');
  }

  req.user = user;
  next();
});

/**
 * Role guard — use after `protect`. Usage: authorize(ROLES.ADMIN)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized('You are not logged in.'));
  }
  if (!roles.includes(req.user.role)) {
    return next(ApiError.forbidden('You do not have permission to perform this action.'));
  }
  return next();
};

module.exports = { protect, authorize };
