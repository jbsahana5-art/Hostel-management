const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.use(verifyToken);

router.post('/', authorizeRoles('student'), feedbackController.submitFeedback);
router.get('/:complaintId', feedbackController.getFeedbackByComplaintId);

module.exports = router;
