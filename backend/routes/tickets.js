const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const ticketController = require('../controllers/ticketController');
const { verifyToken: protect, requireRole: authorize } = require('../middleware/auth');

// Validation rules
const createTicketValidation = [
    check('subject', 'Subject is required').not().isEmpty(),
    check('description', 'Description is required').not().isEmpty(),
    check('department_id', 'Department is required').not().isEmpty()
];

// Routes
router.use(protect); // All routes require login

router.get('/', ticketController.getAllTickets);
router.get('/:id', ticketController.getTicketById);
router.post('/', createTicketValidation, ticketController.createTicket);

// Status & Assignment (Staff/Admin/DeptHead only)
router.put('/:id/status',
    authorize('Admin', 'Department Head', 'Staff/Engineer'),
    ticketController.updateTicketStatus
);

router.put('/:id/assign',
    authorize('Admin', 'Department Head'),
    ticketController.assignTicket
);

module.exports = router;
