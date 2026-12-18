const express = require('express');
const {
  listOpenRequests,
  listMyRequests,
  createRequest,
  updateRequestStatus,
  generateAiLearningPathForRequest,
  previewAiLearningPath,
  acceptRequestByTutor,
  applyToRequest,
  respondToApplication,
} = require('../controllers/request.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', authenticate, authorize('TUTOR', 'ADMIN'), listOpenRequests);
router.get('/mine', authenticate, authorize('STUDENT'), listMyRequests);
router.post('/', authenticate, authorize('STUDENT'), createRequest);
router.post('/ai-preview', authenticate, authorize('STUDENT', 'TUTOR', 'ADMIN'), previewAiLearningPath);
router.patch('/applications/:appId', authenticate, authorize('STUDENT'), respondToApplication);
router.put('/:id/status', authenticate, authorize('STUDENT', 'ADMIN'), updateRequestStatus);
router.post('/:id/ai-learning-path', authenticate, authorize('STUDENT', 'ADMIN'), generateAiLearningPathForRequest);
router.post('/:id/apply', authenticate, authorize('TUTOR'), applyToRequest);
router.post('/:id/accept', authenticate, authorize('TUTOR'), acceptRequestByTutor);

module.exports = router;

