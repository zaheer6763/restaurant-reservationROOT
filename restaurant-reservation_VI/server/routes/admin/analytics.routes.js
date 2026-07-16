const { Router } = require('express');
const handleValidation = require('../../middlewares/handleValidation');
const { overviewValidator } = require('../../validators/admin/analytics.validator');
const { getOverview } = require('../../controllers/admin/analytics.controller');

const router = Router();

router.get('/overview', overviewValidator, handleValidation, getOverview);

module.exports = router;
