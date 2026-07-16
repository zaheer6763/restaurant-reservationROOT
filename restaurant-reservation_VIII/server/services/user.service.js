const User = require('../models/user.model');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const escapeRegex = require('../utils/escapeRegex');

/**
 * All users, with optional search (name/email) and role filter,
 * paginated and sorted by newest-first. Read-only for this phase — no
 * role changes or account edits from the admin panel (not requested in
 * the spec, and changing a user's own role while they're logged in has
 * session implications worth designing deliberately rather than
 * bolting on here).
 */
const listUsers = async ({ search, role, page = 1, limit = 20 } = {}) => {
  const query = {};

  if (role) {
    query.role = role;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const total = await User.countDocuments(query);
  const { skip, limit: pageLimit } = getPagination({ page, limit });

  const users = await User.find(query).sort({ createdAt: -1 }).skip(skip).limit(pageLimit);

  return { users, meta: buildPaginationMeta({ page, limit, total }) };
};

module.exports = { listUsers };
