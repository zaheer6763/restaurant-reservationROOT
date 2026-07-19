const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { signAccessToken } = require('../utils/jwt');
const { COOKIE_NAME, COOKIE_OPTIONS, ROLES } = require('../config/constants');
const env = require('../config/env');
const User = require('../models/user.model');

/**
 * Parses the JWT_ACCESS_EXPIRES_IN value (e.g. "15m", "7d") into a
 * millisecond duration for the cookie's `maxAge`, so the cookie and
 * the token it carries expire at the same time.
 */
const expiresInToMs = (value) => {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return 15 * 60 * 1000; // sane fallback: 15 minutes
  const [, amount, unit] = match;
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return Number(amount) * multipliers[unit];
};

/**
 * Signs a token for the given user and sets it as an httpOnly cookie.
 * httpOnly means client-side JS (including any injected via XSS)
 * cannot read the token — it's only ever sent automatically by the
 * browser on same-site requests. The token is also returned in the
 * JSON body as a convenience for non-browser API clients.
 */
const issueToken = (res, user) => {
  const token = signAccessToken(user.id, user.role);

  res.cookie(COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    maxAge: expiresInToMs(env.JWT_ACCESS_EXPIRES_IN),
  });

  return token;
};

/**
 * @route   POST /api/auth/register
 * @desc    Create a new user account (always as CUSTOMER — role is
 *          never trusted from the request body; admins are provisioned
 *          via the seed script, not self-registration)
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({ name, email, password, role: ROLES.CUSTOMER });
  const token = issueToken(res, user);

  new ApiResponse(201, { user, token }, 'Account created successfully').send(res);
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate a user and issue a session token
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = issueToken(res, user);
  user.password = undefined;

  new ApiResponse(200, { user, token }, 'Logged in successfully').send(res);
});

/**
 * @route   GET /api/auth/me
 * @desc    Return the currently authenticated user
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  new ApiResponse(200, { user: req.user }, 'Current user retrieved').send(res);
});

/**
 * @route   POST /api/auth/logout
 * @desc    Clear the session cookie
 * @access  Private
 *
 * Not explicitly listed in the Phase 1 API spec, but included because
 * an httpOnly cookie can only be cleared server-side — without this,
 * the frontend would have no way to actually log a user out.
 */
const logout = asyncHandler(async (req, res) => {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
  new ApiResponse(200, null, 'Logged out successfully').send(res);
});

module.exports = { register, login, getMe, logout };
