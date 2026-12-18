const express = require('express');
const { chatWithAssistant } = require('../controllers/chat.controller');

const router = express.Router();

// Endpoint công khai cho Trợ lý Ảo AI HueTutor
router.post('/', chatWithAssistant);

module.exports = router;
