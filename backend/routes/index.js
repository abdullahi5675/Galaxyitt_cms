const express = require('express');
const router = express.Router();

// Import route files
const authRoutes = require('./auth');
const userRoutes = require('./users');
const customerRoutes = require('./customers');
const serviceRequestRoutes = require('./serviceRequests');
const serviceRoutes = require('./services');
const departmentRoutes = require('./departments');
const ticketRoutes = require('./tickets');
const dashboardRoutes = require('./dashboard');
const reportRoutes = require('./reports');

const emailRoutes = require('./email');
const notificationRoutes = require('./notifications');
const uploadRoutes = require('./upload');

// Route groups
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/customers', customerRoutes);
router.use('/service-requests', serviceRequestRoutes);
router.use('/services', serviceRoutes);
router.use('/departments', departmentRoutes);
router.use('/tickets', ticketRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/email', emailRoutes);
router.use('/notifications', notificationRoutes);
router.use('/upload', uploadRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Galaxy ITT CMS API'
  });
});

module.exports = router;
