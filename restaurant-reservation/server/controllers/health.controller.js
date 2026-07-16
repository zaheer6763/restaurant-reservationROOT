const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

const MONGOOSE_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

/**
 * @route   GET /api/v1/health
 * @desc    Liveness/readiness probe for load balancers & uptime monitors
 * @access  Public
 */
const getHealth = asyncHandler(async (req, res) => {
  const dbState = MONGOOSE_STATES[mongoose.connection.readyState] || 'unknown';

  const payload = {
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbState,
  };

  new ApiResponse(200, payload, 'Service is healthy').send(res);
});

module.exports = { getHealth };
