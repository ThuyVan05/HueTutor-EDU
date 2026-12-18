const express = require('express');
const {
  listConversations,
  getClassMessages,
  sendClassMessage,
} = require('../controllers/message.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/conversations', authenticate, authorize('STUDENT', 'TUTOR'), listConversations);
router.get('/class/:classId', authenticate, authorize('STUDENT', 'TUTOR'), getClassMessages);
router.post('/class/:classId', authenticate, authorize('STUDENT', 'TUTOR'), sendClassMessage);

module.exports = router;
