const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');
const { ActivityLog } = require('../models');

// Login route
router.post(
  '/login',
  validationMiddleware.validate(validationMiddleware.authValidation.login),
  authController.login
);

// Register route
router.post(
  '/register',
  validationMiddleware.validate(validationMiddleware.authValidation.register),
  authController.register
);

// Get profile route
router.get(
  '/profile',
  authMiddleware.verifyToken,
  authController.getProfile
);

// Update profile route
router.put(
  '/profile',
  authMiddleware.verifyToken,
  validationMiddleware.validate(validationMiddleware.customerValidation.update),
  authController.updateProfile
);

// Change password route
// Change password route
router.post(
  '/change-password',
  authMiddleware.verifyToken,
  validationMiddleware.validate(validationMiddleware.userValidation.changePassword),
  authController.changePassword
);

// Refresh token route
router.post(
  '/refresh',
  validationMiddleware.validate(validationMiddleware.authValidation.refreshToken),
  authController.refreshToken
);

// Forgot password route
router.post(
  '/forgot-password',
  // validationMiddleware.validate(validationMiddleware.authValidation.forgotPassword), // Uncomment later
  authController.forgotPassword
);

// Reset password route
router.post(
  '/reset-password',
  // validationMiddleware.validate(validationMiddleware.authValidation.resetPassword), // Uncomment if validation rule exists
  authController.resetPassword
);

// Logout route
router.post(
  '/logout',
  authMiddleware.verifyToken,
  (req, res) => {
    // In real app, you might want to blacklist the token

    // Log logout activity
    if (req.user) {
      // Note: This needs to be async but we can fire and forget or await if we make the callback async
      ActivityLog.create({
        user_id: req.user.id,
        action: 'Logout',
        description: 'User logged out',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      }).catch(err => console.error('Logout log error:', err));
    }

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  }
);

module.exports = router;
