const express = require('express');
const router = express.Router();
const serviceRequestController = require('../controllers/serviceRequestController');
const validationMiddleware = require('../middleware/validation');
const authMiddleware = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(authMiddleware.verifyToken);

// Get all service requests
router.get(
  '/',
  validationMiddleware.validate([
    ...validationMiddleware.queryValidation.pagination,
    ...validationMiddleware.queryValidation.status,
    ...validationMiddleware.queryValidation.priority,
    ...validationMiddleware.queryValidation.dateRange
  ]),
  serviceRequestController.getAllServiceRequests
);

// Get service request by ID
router.get(
  '/:id',
  validationMiddleware.validate(validationMiddleware.paramValidation.id),
  serviceRequestController.getServiceRequestById
);

// Get service request by tracking ID
router.get(
  '/tracking/:trackingId',
  validationMiddleware.validate(validationMiddleware.paramValidation.trackingId),
  serviceRequestController.getServiceRequestByTrackingId
);

// Create new service request
router.post(
  '/',
  authMiddleware.requireRole('Customer'),
  validationMiddleware.validate(validationMiddleware.serviceRequestValidation.create),
  serviceRequestController.createServiceRequest
);

// Update service request status
router.put(
  '/:id/status',
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.serviceRequestValidation.status
  ]),
  serviceRequestController.updateServiceRequestStatus
);

// Assign service request
router.put(
  '/:id/assign',
  authMiddleware.requireRole('Admin', 'Department Head', 'Office User'),
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.serviceRequestValidation.assign
  ]),
  serviceRequestController.assignServiceRequest
);

// Update service request
router.put(
  '/:id',
  validationMiddleware.validate([
    ...validationMiddleware.paramValidation.id,
    ...validationMiddleware.serviceRequestValidation.update
  ]),
  serviceRequestController.updateServiceRequestStatus
);

// Get service request statistics
router.get(
  '/stats/overview',
  serviceRequestController.getServiceRequestStats
);

module.exports = router;
