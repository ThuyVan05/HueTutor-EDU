const express = require('express');
const {
  listTutors,
  getTutorById,
  getMyTutorProfile,
  updateMyTutorProfile,
  uploadMyAvatar,
  uploadMyStudentCard,
  getMyStudentCard,
  updateMySchedules,
} = require('../controllers/tutor.controller');
const { authenticate, optionalAuth, authorize } = require('../middlewares/auth.middleware');
const { uploadStudentCard, uploadAvatar } = require('../middlewares/upload.middleware');

const router = express.Router();

router.get('/', optionalAuth, listTutors);

router.get('/me/profile', authenticate, authorize('TUTOR'), getMyTutorProfile);
router.put('/me/profile', authenticate, authorize('TUTOR'), updateMyTutorProfile);
router.post(
  '/me/avatar',
  authenticate,
  authorize('TUTOR'),
  uploadAvatar.single('avatar'),
  uploadMyAvatar
);
router.post(
  '/me/student-card',
  authenticate,
  authorize('TUTOR'),
  uploadStudentCard.single('student_card'),
  uploadMyStudentCard
);
router.get('/me/student-card', authenticate, authorize('TUTOR'), getMyStudentCard);
router.put('/me/schedules', authenticate, authorize('TUTOR'), updateMySchedules);

router.get('/:id', optionalAuth, getTutorById);

module.exports = router;

