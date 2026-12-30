const express = require('express');
const {
  listMyClasses,
  bookTrialClass,
  getClassById,
  updateClassStatus,
  confirmTrialByTutor,
  activateOfficialClass,
  proposeRateAdjustment,
  respondRateAdjustment,
  cancelRateProposal,
  generateClassLearningPath,
  suggestNextSessionPlan,
  createClassMilestone,
  updateMilestone,
} = require('../controllers/class.controller');
const { createAttendanceLog } = require('../controllers/attendance.controller');
const { listClassReviews, createReview } = require('../controllers/review.controller');
const {
  listScheduleChanges,
  createScheduleChange,
  respondScheduleChange,
} = require('../controllers/scheduleChange.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', authenticate, listMyClasses);
router.post('/trial', authenticate, authorize('STUDENT'), bookTrialClass);
router.patch(
  '/schedule-changes/:id',
  authenticate,
  authorize('STUDENT', 'TUTOR', 'ADMIN'),
  respondScheduleChange
);
router.get('/:id', authenticate, getClassById);
router.patch('/:id/status', authenticate, updateClassStatus);
router.patch('/:id/confirm-trial', authenticate, authorize('TUTOR'), confirmTrialByTutor);
router.patch('/:id/activate', authenticate, authorize('STUDENT'), activateOfficialClass);
router.patch('/:id/confirm-official', authenticate, authorize('STUDENT'), activateOfficialClass);
router.post('/:id/rate-proposal', authenticate, authorize('TUTOR'), proposeRateAdjustment);
router.patch(
  '/:id/rate-proposal/respond',
  authenticate,
  authorize('STUDENT'),
  respondRateAdjustment
);
router.delete('/:id/rate-proposal', authenticate, authorize('TUTOR'), cancelRateProposal);
router.post('/:id/learning-path/generate', authenticate, generateClassLearningPath);
router.post(
  '/:id/next-session-plan/suggest',
  authenticate,
  authorize('TUTOR', 'ADMIN'),
  suggestNextSessionPlan
);
router.post('/:id/milestones', authenticate, authorize('TUTOR', 'ADMIN'), createClassMilestone);
router.patch('/:id/milestones/:milestoneId', authenticate, authorize('TUTOR', 'ADMIN'), updateMilestone);

router.post('/:classId/attendance', authenticate, authorize('TUTOR', 'ADMIN'), createAttendanceLog);
router.get('/:classId/reviews', authenticate, listClassReviews);
router.post('/:classId/reviews', authenticate, authorize('STUDENT', 'TUTOR'), createReview);
router.get('/:classId/schedule-changes', authenticate, listScheduleChanges);
router.post(
  '/:classId/schedule-changes',
  authenticate,
  authorize('STUDENT', 'TUTOR'),
  createScheduleChange
);

module.exports = router;

