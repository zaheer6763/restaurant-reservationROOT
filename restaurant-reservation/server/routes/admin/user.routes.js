const { Router } = require('express');
const { listUsers } = require('../../controllers/admin/user.controller');

const router = Router();

router.get('/', listUsers);

module.exports = router;
