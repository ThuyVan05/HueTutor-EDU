const express = require('express');
const {
  getAnalyticsDashboard,
  listTutorVerifications,
  getTutorStudentCardForAdmin,
  decideTutorVerification,
  listUsers,
  toggleUserActive,
  listReviewsForModeration,
  toggleReviewVisibility,
  listClassesForAdmin,
} = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getAnalyticsDashboard);
router.get('/stats', getAnalyticsDashboard);
router.get('/verifications', listTutorVerifications);
router.get('/tutors/:tutorId/student-card', getTutorStudentCardForAdmin);
router.patch('/verifications/:tutorId', decideTutorVerification);

router.get('/users', listUsers);
router.patch('/users/:id/toggle-active', toggleUserActive);

router.get('/reviews', listReviewsForModeration);
router.patch('/reviews/:id/visibility', toggleReviewVisibility);

router.get('/classes', listClassesForAdmin);

module.exports = router;

