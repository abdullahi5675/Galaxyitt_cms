const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get all users (Admin, Department Head, Office User only)
router.get(
  '/',
  authMiddleware.requireRole('Admin', 'Department Head', 'Office User'),
  validationMiddleware.validate(validationMiddleware.queryValidation.pagination),
  userController.getAllUsers
);

// Get user by ID
// This route matches /:id, so it must be placed AFTER specific sub-routes like /profile/...
// Moved to bottom of file
/* 
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  userController.getUserById
); 
*/

// Create new user (Admin only)
router.post(
  '/',
  authMiddleware.requireRole('Admin', 'Department Head'),
  validationMiddleware.validate(validationMiddleware.userValidation.create),
  userController.createUser
);

// Update user
router.put(
  '/:id',
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.userValidation.update
  ]),
  userController.updateUser
);

// Delete user (Admin only)
router.delete(
  '/:id',
  authMiddleware.requireRole('Admin'),
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  userController.deleteUser
);

// Get user statistics (Admin, Department Head only)
router.get(
  '/stats/overview',
  authMiddleware.requireRole('Admin', 'Department Head'),
  userController.getUserStats
);

// User profile routes (already handled in auth routes)
// These are included here for completeness

// Profile management routes
// Update notification preferences
router.put(
  '/profile/notifications',
  userController.updateNotificationPreferences
);

// Update user preferences
router.put(
  '/profile/preferences',
  userController.updateUserPreferences
);

// Get activity log
router.get(
  '/profile/activity-log',
  userController.getUserActivityLog
);

// Download user data
router.get(
  '/profile/download-data',
  userController.downloadUserData
);

// Delete account
router.delete(
  '/profile/delete-account',
  userController.deleteUserAccount
);


// Get user by ID (Moved to end to avoid conflict with /profile routes)
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  userController.getUserById
);

module.exports = router;
