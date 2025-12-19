const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get overview statistics
router.get(
  '/overview',
  dashboardController.getOverviewStats
);

// Get department statistics
router.get(
  '/department-stats',
  dashboardController.getDepartmentStats
);

// Get recent activities
router.get(
  '/recent-activities',
  dashboardController.getRecentActivities
);

// Get performance metrics
router.get(
  '/performance',
  dashboardController.getPerformanceMetrics
);

// Get department head statistics
router.get(
  '/department-head-stats',
  dashboardController.getDepartmentHeadStats
);

// Get staff statistics
router.get(
  '/staff-stats',
  dashboardController.getStaffStats
);

module.exports = router;
