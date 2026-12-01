const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

// All staff endpoints require staff role (or admin)
router.use(verifyToken, authorizeRoles('staff', 'admin'));

router.get('/complaints', staffController.getAssignedComplaints);
router.put('/complaints/:id/status', staffController.updateStaffStatus);

module.exports = router;
