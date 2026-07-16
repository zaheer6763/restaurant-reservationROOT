const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Signs an access token carrying the user's id and role.
 * Only JWT_ACCESS_SECRET is used in this phase — JWT_REFRESH_SECRET is
 * already validated in config/env.js and reserved for a future
 * refresh-token-rotation phase, so it stays unused (not dead code,
 * just not wired up yet).
 */
const signAccessToken = (userId, role) => {
  return jwt.sign({ sub: userId, role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
};

const verifyAccessToken = (token) => jwt.verify(token, env.JWT_ACCESS_SECRET);

module.exports = { signAccessToken, verifyAccessToken };
