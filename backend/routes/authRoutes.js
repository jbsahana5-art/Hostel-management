const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

// Public routes
router.post('/register', authController.registerStudent);
router.post('/login', authController.login);
router.post('/logout', (req, res) => res.json({ success: true, message: 'Logged out successfully.' }));

// Protected routes
router.get('/me', verifyToken, authController.getMe);
router.put('/language', verifyToken, authController.updateLanguage);

module.exports = router;
