const { Router } = require('express');
const { register, login, getMe, logout } = require('../controllers/auth.controller');
const { registerValidator, loginValidator } = require('../validators/auth.validator');
const handleValidation = require('../middlewares/handleValidation');
const { protect } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimiter');

const router = Router();

router.post('/register', authLimiter, registerValidator, handleValidation, register);
router.post('/login', authLimiter, loginValidator, handleValidation, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
