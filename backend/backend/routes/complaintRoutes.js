const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

// All complaint endpoints require token verification
router.use(verifyToken);

router.post('/', authorizeRoles('student'), upload.single('image'), complaintController.createComplaint);
router.get('/my', authorizeRoles('student'), complaintController.getMyComplaints);
router.get('/', complaintController.getComplaints);
router.get('/stats', complaintController.getDashboardStats);
router.get('/:id', complaintController.getComplaintById);

module.exports = router;
