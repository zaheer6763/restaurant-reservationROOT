const { Router } = require('express');
const { protect, authorize } = require('../../middlewares/auth');
const { ROLES } = require('../../config/constants');

const router = Router();

// Every /api/admin/* route requires a logged-in ADMIN. Applied once
// here rather than per-route, so there's exactly one place that can
// ever get this wrong.
router.use(protect, authorize(ROLES.ADMIN));

router.use('/reservations', require('./reservation.routes'));
router.use('/tables', require('./table.routes'));
router.use('/users', require('./user.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/analytics', require('./analytics.routes'));

module.exports = router;
