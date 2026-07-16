const User = require('../models/user.model');

/**
 * All users, most recently registered first. Read-only for this phase
 * — no role changes or account edits from the admin panel (not
 * requested in the spec, and changing a user's own role while they're
 * logged in has session implications worth designing deliberately
 * rather than bolting on here).
 */
const listUsers = async () => User.find().sort({ createdAt: -1 });

module.exports = { listUsers };
