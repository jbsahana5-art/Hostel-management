const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const adminRoutes = require('./routes/adminRoutes');
const staffRoutes = require('./routes/staffRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*',
  credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve static frontend web application
app.use(express.static(path.join(__dirname, '../frontend')));

// Healthcheck API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'SAHAYA Backend API Server',
    version: '1.0.0',
    timestamp: new Date()
  });
});

// API Routes
app.get('/api/staff', require('./controllers/adminController').getStaffList);
app.get('/api/students', adminRoutes.getStudentsList || require('./controllers/adminController').getStudentsList);
app.get('/api/students/:studentId', require('./controllers/adminController').getStudentById);
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/feedback', feedbackRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('API Error Stack:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An unexpected server error occurred.'
  });
});

// Start Express Listener
app.listen(PORT, () => {
  console.log(`🚀 SAHAYA Backend API running on http://localhost:${PORT}`);
});
