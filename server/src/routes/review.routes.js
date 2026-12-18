const express = require('express');
const { reportReview } = require('../controllers/review.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/:id/report', authenticate, reportReview);

module.exports = router;

