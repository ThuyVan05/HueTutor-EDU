const express = require('express');
const { confirmAttendanceLog } = require('../controllers/attendance.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.patch('/:id/confirm', authenticate, authorize('STUDENT', 'ADMIN'), confirmAttendanceLog);

module.exports = router;

