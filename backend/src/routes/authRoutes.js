const express = require('express');
const router = express.Router();

const {
  login,
  register
} = require('../controllers/authController');

const authRateLimiter = require('../middlewares/authRateLimiter');
const registerValidator = require('../middlewares/registerValidator');

router.post('/login', authRateLimiter, login);
router.post('/register', authRateLimiter, registerValidator, register);

module.exports = router;