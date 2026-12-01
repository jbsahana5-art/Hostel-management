const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const complaintController = require('../controllers/complaintController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

// All admin endpoints require admin role
router.use(verifyToken, authorizeRoles('admin'));

router.get('/complaints', complaintController.getComplaints);
router.post('/complaints', adminController.createAdminComplaint);
router.put('/complaints/:id/assign', adminController.assignStaff);
router.put('/complaints/:id/priority', adminController.updatePriority);
router.put('/complaints/:id/status', adminController.updateStatus);
router.get('/staff', adminController.getStaffList);
router.get('/students/search', adminController.getStudentsList);
router.get('/students/:studentId/complaints', adminController.getStudentComplaints);
router.get('/students/:studentId', adminController.getStudentById);
router.get('/students', adminController.getStudentsList);

module.exports = router;
