const express = require('express');
const {
  register,
  login,
  googleAuth,
  getMe,
  updateMe,
  changePassword,
} = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, updateMe);
router.patch('/change-password', authenticate, changePassword);

module.exports = router;
