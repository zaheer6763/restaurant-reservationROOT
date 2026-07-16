const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const dashboardService = require('../../services/dashboard.service');

/**
 * @route   GET /api/admin/dashboard/stats
 * @access  Private (admin)
 */
const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getAdminStats();
  new ApiResponse(200, { stats }, 'Dashboard stats retrieved successfully').send(res);
});

module.exports = { getStats };
