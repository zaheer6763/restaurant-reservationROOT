const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const userService = require('../../services/user.service');

/**
 * @route   GET /api/admin/users
 * @desc    List users, with optional search (name/email) and role
 *          filter, paginated.
 * @access  Private (admin)
 */
const listUsers = asyncHandler(async (req, res) => {
  const { search, role, page, limit } = req.query;

  const { users, meta } = await userService.listUsers({ search, role, page, limit });

  new ApiResponse(200, { users }, 'Users retrieved successfully', meta).send(res);
});

module.exports = { listUsers };
