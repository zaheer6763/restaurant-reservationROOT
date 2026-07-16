const { Router } = require('express');
const handleValidation = require('../../middlewares/handleValidation');
const { listUsersValidator } = require('../../validators/admin/user.validator');
const { listUsers } = require('../../controllers/admin/user.controller');

const router = Router();

router.get('/', listUsersValidator, handleValidation, listUsers);

module.exports = router;
