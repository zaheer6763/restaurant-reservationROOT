const { Router } = require('express');
const { getStats } = require('../../controllers/admin/dashboard.controller');

const router = Router();

router.get('/stats', getStats);

module.exports = router;
