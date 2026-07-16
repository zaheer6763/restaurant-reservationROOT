const { Router } = require('express');
const ApiResponse = require('../utils/ApiResponse');

const router = Router();

/**
 * Central route aggregator.
 * Each resource (auth, restaurants, reservations, tables, users, ...)
 * gets its own file in this folder and is mounted here — the whole
 * API surface is visible at a glance from this one file.
 */

router.get('/', (req, res) => {
  new ApiResponse(200, { version: '1.0.0' }, 'Restaurant Reservation API').send(res);
});

router.use('/health', require('./health.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/reservations', require('./reservation.routes'));
router.use('/admin', require('./admin/index'));

module.exports = router;
