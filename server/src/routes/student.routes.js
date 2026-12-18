const express = require('express');
const { getMyStudentProfile, updateMyStudentProfile } = require('../controllers/student.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/me/profile', authenticate, authorize('STUDENT'), getMyStudentProfile);
router.put('/me/profile', authenticate, authorize('STUDENT'), updateMyStudentProfile);

module.exports = router;
