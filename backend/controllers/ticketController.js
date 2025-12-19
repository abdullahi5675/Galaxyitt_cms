const { User, Department, Notification, Role, ActivityLog } = require('../models');
const Ticket = require('../models/Ticket');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const emailService = require('../utils/emailService');

const ticketController = {
    // Get all tickets
    getAllTickets: async (req, res) => {
        try {
            const {
                status,
                priority,
                department,
                customer_id,
                assigned_to,
                page = 1,
                limit = 10
            } = req.query;

            const where = {};

            // Role-based filtering
            if (req.user.role === 'Customer') {
                where.customer_id = req.user.id;
            } else if (req.user.role === 'Department Head') {
                where.department_id = req.user.department_id;
            } else if (req.user.role === 'Staff/Engineer') {
                where.assigned_to = req.user.id;
            }

            // Filter params
            if (status) where.status = status;
            if (priority) where.priority = priority;
            if (customer_id) where.customer_id = customer_id;
            if (assigned_to) where.assigned_to = assigned_to;

            const include = [
                {
                    model: User,
                    as: 'Customer',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'company_name']
                },
                {
                    model: Department,
                    attributes: ['id', 'name']
                },
                {
                    model: User,
                    as: 'AssignedTo',
                    attributes: ['id', 'first_name', 'last_name', 'email']
                }
            ];

            if (department) {
                include[1].where = { name: department };
            }

            const offset = (page - 1) * limit;

            const { count, rows: tickets } = await Ticket.findAndCountAll({
                where,
                include,
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['created_at', 'DESC']]
            });

            res.json({
                success: true,
                count,
                totalPages: Math.ceil(count / limit),
                currentPage: parseInt(page),
                tickets
            });

        } catch (error) {
            console.error('Get all tickets error:', error);
            res.status(500).json({ success: false, error: 'Server error' });
        }
    },

    // Get ticket by ID
    getTicketById: async (req, res) => {
        try {
            const { id } = req.params;

            const ticket = await Ticket.findByPk(id, {
                include: [
                    {
                        model: User,
                        as: 'Customer',
                        attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'company_name']
                    },
                    {
                        model: Department,
                        attributes: ['id', 'name']
                    },
                    {
                        model: User,
                        as: 'AssignedTo',
                        attributes: ['id', 'first_name', 'last_name', 'email']
                    }
                ]
            });

            if (!ticket) {
                return res.status(404).json({ success: false, error: 'Ticket not found' });
            }

            // Access control
            if (req.user.role === 'Customer' && ticket.customer_id !== req.user.id) {
                return res.status(403).json({ success: false, error: 'Not authorized to view this ticket' });
            }
            if (req.user.role === 'Department Head' && ticket.department_id !== req.user.department_id) {
                return res.status(403).json({ success: false, error: 'Not authorized to view this ticket' });
            }

            res.json({ success: true, ticket });

        } catch (error) {
            console.error('Get ticket by ID error:', error);
            res.status(500).json({ success: false, error: 'Server error' });
        }
    },

    // Create new ticket
    createTicket: async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { department_id, subject, description, priority } = req.body;
            const customer_id = req.user.id;

            // Generate Ticket Number
            const ticketNumber = `TKT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

            const ticket = await Ticket.create({
                ticket_number: ticketNumber,
                customer_id,
                department_id,
                subject,
                description,
                priority: priority || 'Medium',
                status: 'Open'
            });

            // Fetch full customer details to ensure we have name for email
            const customer = await User.findByPk(customer_id);

            // Notify Department Head
            let deptHead = null;
            if (department_id) {
                deptHead = await User.findOne({
                    where: { department_id },
                    include: [{ model: Role, where: { name: 'Department Head' } }]
                });

                if (deptHead) {
                    await Notification.create({
                        user_id: deptHead.id,
                        type: 'info',
                        message: `New Ticket ${ticketNumber}: ${subject}`,
                        related_resource_id: ticket.id,
                        related_resource_type: 'ticket'
                    });

                    // Send Email to Customer and Department Head
                    await emailService.sendSupportTicketCreatedEmail(
                        customer.email,
                        `${customer.first_name} ${customer.last_name}`,
                        ticketNumber,
                        { subject, description, priority: priority || 'Medium' },
                        deptHead.email,
                        `${deptHead.first_name} ${deptHead.last_name}`
                    );
                }
            }

            // Log activity
            await ActivityLog.create({
                user_id: req.user.id,
                action: 'Ticket Created',
                description: `Created ticket ${ticketNumber}`,
                ip_address: req.ip,
                user_agent: req.get('user-agent'),
                metadata: { ticket_id: ticket.id, ticket_number: ticketNumber }
            });

            res.status(201).json({
                success: true,
                message: 'Ticket created successfully',
                ticket
            });

        } catch (error) {
            console.error('Create ticket error:', error);
            res.status(500).json({ success: false, error: 'Server error' });
        }
    },

    // Update ticket status
    updateTicketStatus: async (req, res) => {
        try {
            const { id } = req.params;
            const { status, resolution } = req.body;

            const ticket = await Ticket.findByPk(id, {
                include: [
                    { model: User, as: 'Customer', attributes: ['id', 'email', 'first_name', 'last_name'] },
                    { model: Department, include: [{ model: User, include: [{ model: Role, where: { name: 'Department Head' } }] }] } // Optimistic fetching of Dept Head
                ]
            });

            if (!ticket) {
                return res.status(404).json({ success: false, error: 'Ticket not found' });
            }

            const updates = { status };
            if (resolution) updates.resolution = resolution;
            if (status === 'Closed' || status === 'Resolved') {
                updates.closed_at = new Date();
            }

            await ticket.update(updates);

            // Notify Customer
            if (ticket.Customer) {
                await Notification.create({
                    user_id: ticket.Customer.id,
                    type: 'info',
                    message: `Ticket ${ticket.ticket_number} status updated to ${status}`,
                    related_resource_id: ticket.id,
                    related_resource_type: 'ticket'
                });

                // Send Email if Resolved/Closed
                if (status === 'Resolved' || status === 'Closed') {
                    // Find Dept Head email (approximate logic, assuming 1 dept head)
                    const deptHead = await User.findOne({
                        where: { department_id: ticket.department_id },
                        include: [{ model: Role, where: { name: 'Department Head' } }]
                    });

                    await emailService.sendTicketResolvedEmail(
                        ticket.Customer.email,
                        `${ticket.Customer.first_name} ${ticket.Customer.last_name}`,
                        ticket.ticket_number,
                        deptHead ? deptHead.email : 'admin@galaxyitt.com',
                        deptHead ? `${deptHead.first_name} ${deptHead.last_name}` : 'Admin',
                        resolution // Pass resolution note
                    );
                }
            }

            res.json({ success: true, message: `Ticket status updated to ${status}`, ticket });

        } catch (error) {
            console.error('Update ticket status error:', error);
            res.status(500).json({ success: false, error: 'Server error' });
        }
    },

    // Assign ticket
    assignTicket: async (req, res) => {
        try {
            const { id } = req.params;
            const { assigned_to } = req.body;

            const ticket = await Ticket.findByPk(id, {
                include: [{ model: User, as: 'Customer', attributes: ['first_name', 'last_name'] }]
            });
            if (!ticket) {
                return res.status(404).json({ success: false, error: 'Ticket not found' });
            }

            const staff = await User.findByPk(assigned_to);
            if (!staff) {
                return res.status(404).json({ success: false, error: 'Staff not found' });
            }

            await ticket.update({
                assigned_to,
                status: 'In Progress' // Auto-update status on assignment
            });

            // Notify Staff
            await Notification.create({
                user_id: assigned_to,
                type: 'info',
                message: `You have been assigned Ticket ${ticket.ticket_number}`,
                related_resource_id: ticket.id,
                related_resource_type: 'ticket'
            });

            // Send Email to Staff
            await emailService.sendTicketAssignedToStaffEmail(
                staff.email,
                `${staff.first_name} ${staff.last_name}`,
                ticket.ticket_number,
                {
                    subject: ticket.subject,
                    priority: ticket.priority,
                    customerName: `${ticket.Customer?.first_name} ${ticket.Customer?.last_name}`
                }
            );

            res.json({ success: true, message: `Ticket assigned to ${staff.first_name}` });

        } catch (error) {
            console.error('Assign ticket error:', error);
            res.status(500).json({ success: false, error: 'Server error' });
        }
    }
};

module.exports = ticketController;
