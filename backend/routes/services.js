const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get all services
router.get(
  '/',
  validationMiddleware.validate(validationMiddleware.queryValidation.pagination),
  serviceController.getAllServices
);

// Get service by ID
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  serviceController.getServiceById
);

// Get service statistics
router.get(
  '/stats/overview',
  serviceController.getServiceStats
);

// Create new service (Admin only)
router.post(
  '/',
  authMiddleware.requireRole('Admin'),
  validationMiddleware.validate(validationMiddleware.serviceValidation.create),
  serviceController.createService
);

// Update service (Admin only)
router.put(
  '/:id',
  authMiddleware.requireRole('Admin'),
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.serviceValidation.update
  ]),
  serviceController.updateService
);

module.exports = router;
