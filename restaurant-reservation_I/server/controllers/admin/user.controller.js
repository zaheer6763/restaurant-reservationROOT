const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const userService = require('../../services/user.service');

/**
 * @route   GET /api/admin/users
 * @access  Private (admin)
 */
const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers();
  new ApiResponse(200, { users, count: users.length }, 'Users retrieved successfully').send(res);
});

module.exports = { listUsers };
