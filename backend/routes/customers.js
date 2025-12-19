const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get all customers
router.get(
  '/',
  authMiddleware.requireRole('Admin', 'Department Head', 'Office User', 'Finance/Admin'),
  validationMiddleware.validate([
    ...validationMiddleware.queryValidation.pagination,
    ...validationMiddleware.queryValidation.status
  ]),
  customerController.getAllCustomers
);

// Get customer by ID
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  customerController.getCustomerById
);

// Create new customer (Admin, Office User only)
router.post(
  '/',
  authMiddleware.requireRole('Admin', 'Office User'),
  validationMiddleware.validate(validationMiddleware.customerValidation.create),
  customerController.createCustomer
);

// Update customer
router.put(
  '/:id',
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.customerValidation.update
  ]),
  customerController.updateCustomer
);

// Get customer statistics
router.get(
  '/stats/overview',
  authMiddleware.requireRole('Admin', 'Department Head', 'Office User', 'Finance/Admin'),
  customerController.getCustomerStats
);

module.exports = router;
