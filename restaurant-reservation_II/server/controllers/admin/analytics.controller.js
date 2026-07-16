const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const analyticsService = require('../../services/analytics.service');

/**
 * @route   GET /api/admin/analytics/overview
 * @desc    Current occupancy percentage + a reservation-count trend
 *          for the last `days` days (default 7, max 90).
 * @access  Private (admin)
 */
const getOverview = asyncHandler(async (req, res) => {
  const days = req.query.days ? Number(req.query.days) : 7;

  const [occupancy, trends] = await Promise.all([
    analyticsService.getOccupancyPercentage(),
    analyticsService.getReservationTrends(days),
  ]);

  new ApiResponse(200, { ...occupancy, trends }, 'Analytics retrieved successfully').send(res);
});

module.exports = { getOverview };
