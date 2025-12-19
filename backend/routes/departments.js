const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get all departments
router.get(
  '/',
  departmentController.getAllDepartments
);

// Get department by ID
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  departmentController.getDepartmentById
);

// Get department statistics
router.get(
  '/:id/stats',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  departmentController.getDepartmentStats
);

// Get department dashboard
router.get(
  '/:id/dashboard',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  departmentController.getDepartmentDashboard
);

// Create new department (Admin only)
router.post(
  '/',
  authMiddleware.requireRole('Admin'),
  validationMiddleware.validate(validationMiddleware.departmentValidation.create),
  departmentController.createDepartment
);

// Update department (Admin only)
router.put(
  '/:id',
  authMiddleware.requireRole('Admin'),
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.departmentValidation.update
  ]),
  departmentController.updateDepartment
);

module.exports = router;
