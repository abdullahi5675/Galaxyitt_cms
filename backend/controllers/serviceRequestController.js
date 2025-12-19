const { ServiceRequest, User, Service, Department, WorkflowLog, Notification, Role, ActivityLog } = require('../models');

const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { sequelize, Sequelize } = require('../config/database');
const emailService = require('../utils/emailService');
const { createNotification, notificationTemplates } = require('../utils/notificationHelper');

const serviceRequestController = {
  // Get all service requests
  getAllServiceRequests: async (req, res) => {
    try {
      const {
        status,
        priority,
        department,
        customer_id,
        assigned_to,
        start_date,
        end_date,
        page = 1,
        limit = 10
      } = req.query;

      const where = {};

      // Auto-filter by customer_id if user is a Customer
      if (req.user && req.user.role === 'Customer') {
        where.customer_id = req.user.id;
      }
      // Auto-filter by department_id if user is Department Head
      if (req.user && (req.user.role === 'Department Head' || (req.user.Role && req.user.Role.name === 'Department Head'))) {
        where.department_id = req.user.department_id;
      }
      const include = [
        {
          model: User,
          as: 'Customer',
          attributes: ['id', 'first_name', 'last_name', 'email', 'company_name']
        },
        {
          model: Service,
          attributes: ['id', 'name']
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

      if (status) {
        where.status = status;
      }

      if (priority) {
        where.priority = priority;
      }

      if (department) {
        include[2].where = { name: department };
      }

      if (customer_id) {
        where.customer_id = customer_id;
      }

      if (assigned_to) {
        where.assigned_to = assigned_to;
      }

      if (start_date && end_date) {
        where.created_at = {
          [Op.between]: [new Date(start_date), new Date(end_date)]
        };
      }

      const offset = (page - 1) * limit;

      const { count, rows: requests } = await ServiceRequest.findAndCountAll({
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
        serviceRequests: requests.map(request => ({
          id: request.id,
          tracking_id: request.tracking_id,
          Customer: request.Customer,
          Service: request.Service,
          Department: request.Department,
          title: request.title,
          description: request.description,
          priority: request.priority,
          status: request.status,
          AssignedTo: request.AssignedTo,
          estimated_completion_date: request.estimated_completion_date,
          actual_completion_date: request.actual_completion_date,
          is_site_survey_needed: request.is_site_survey_needed,
          documents: request.documents,
          created_at: request.created_at,
          updated_at: request.updated_at
        }))
      });

    } catch (error) {
      console.error('Get all service requests error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get service request by ID
  getServiceRequestById: async (req, res) => {
    try {
      const { id } = req.params;

      const request = await ServiceRequest.findByPk(id, {
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['id', 'first_name', 'last_name', 'email', 'phone', 'company_name']
          },
          {
            model: Service,
            attributes: ['id', 'name', 'description', 'sla_days', 'base_price']
          },
          {
            model: Department,
            attributes: ['id', 'name', 'description']
          },
          {
            model: User,
            as: 'AssignedTo',
            attributes: ['id', 'first_name', 'last_name', 'email', 'phone']
          }
        ]
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          error: 'Service request not found'
        });
      }

      // Tickets removed

      // Get feedback if completed
      let feedback = null;
      if (request.status === 'Completed') {
        feedback = await Feedback.findOne({
          where: { request_id: request.id }
        });
      }

      res.json({
        success: true,
        request: {
          id: request.id,
          tracking_id: request.tracking_id,
          customer: request.Customer,
          service: request.Service,
          department: request.Department,
          title: request.title,
          description: request.description,
          priority: request.priority,
          status: request.status,
          assigned_to: request.AssignedTo,
          estimated_completion_date: request.estimated_completion_date,
          actual_completion_date: request.actual_completion_date,
          is_site_survey_needed: request.is_site_survey_needed,
          documents: request.documents,
          created_at: request.created_at,
          updated_at: request.updated_at,
          feedback: feedback
        }
      });

    } catch (error) {
      console.error('Get service request by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get service request by tracking ID
  getServiceRequestByTrackingId: async (req, res) => {
    try {
      const { trackingId } = req.params;

      const request = await ServiceRequest.findOne({
        where: { tracking_id: trackingId },
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['id', 'first_name', 'last_name', 'email', 'company_name']
          },
          {
            model: Service,
            attributes: ['id', 'name']
          },
          {
            model: Department,
            attributes: ['id', 'name']
          }
        ]
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          error: 'Service request not found'
        });
      }

      res.json({
        success: true,
        request: {
          id: request.id,
          tracking_id: request.tracking_id,
          customer: request.Customer,
          service: request.Service,
          department: request.Department,
          title: request.title,
          status: request.status,
          priority: request.priority,
          created_at: request.created_at,
          estimated_completion_date: request.estimated_completion_date,
          is_site_survey_needed: request.is_site_survey_needed,
          documents: request.documents
        }
      });

    } catch (error) {
      console.error('Get service request by tracking ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Create new service request
  createServiceRequest: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        customer_id,
        service_id,
        department_id,
        title,
        description,
        priority,
        is_site_survey_needed,
        documents
      } = req.body;

      // Verify customer exists
      const customer = await User.findByPk(customer_id);
      if (!customer) {
        return res.status(404).json({
          success: false,
          error: 'Customer not found'
        });
      }

      // Verify service exists
      const service = await Service.findByPk(service_id);
      if (!service) {
        return res.status(404).json({
          success: false,
          error: 'Service not found'
        });
      }

      // Generate tracking ID
      const trackingId = `REQ-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

      // Map is_site_survey_needed from various possible input keys
      const isSiteSurveyNeeded = req.body.is_site_survey_needed || req.body.isSiteSurveyNeeded || false;

      // Create service request
      const request = await ServiceRequest.create({
        tracking_id: trackingId,
        customer_id,
        service_id,
        department_id: department_id || service.department_id,
        title,
        description,
        priority: priority || 'Medium',
        status: 'Submitted',
        is_site_survey_needed: isSiteSurveyNeeded,
        documents: documents ? JSON.stringify(documents) : '[]',
        created_at: new Date()
      });

      // Find Department Head to notify
      const deptHead = await User.findOne({
        where: { department_id: request.department_id },
        include: [{
          model: Role,
          where: { name: 'Department Head' }
        }]
      });

      // Notify Department Head
      let adminEmail = 'admin@galaxyitt.com'; // Fallback
      let adminName = 'System Admin';

      if (deptHead) {
        console.log(`✅ Found Department Head for Dept ${request.department_id}: ${deptHead.email}`);
        adminEmail = deptHead.email;
        adminName = `${deptHead.first_name} ${deptHead.last_name}`;

        await Notification.create({
          user_id: deptHead.id,
          type: 'info',
          message: `New Service Request ${request.tracking_id} requires attention. Site Survey: ${request.is_site_survey_needed ? 'YES' : 'NO'}`,
          related_resource_id: request.id,
          related_resource_type: 'service_request'
        });
      } else {
        console.warn(`⚠️ No Department Head found for Dept ID ${request.department_id}. Defaulting to System Admin.`);
      }

      // Send email notifications (Non-blocking)
      try {
        if (customer.email) {
          console.log(`📧 Sending email to Customer: ${customer.email} and Admin: ${adminEmail}`);
          // Ensure documents is an array
          const attachments = Array.isArray(documents) ? documents : [];
          console.log(`📎 Attachments: ${attachments.length} files`);

          emailService.sendServiceRequestCreatedEmail(
            customer.email,
            `${customer.first_name} ${customer.last_name}`,
            request.tracking_id,
            {
              service: service.name,
              description: description,
              priority: priority || 'Medium',
              expectedCompletion: service.sla_days ? `${service.sla_days} days` : 'TBD',
              siteSurvey: isSiteSurveyNeeded
            },
            adminEmail,
            adminName,
            attachments
          ).catch(err => console.error('Background Email Error (Create):', err.message));
        } else {
          console.warn(`⚠️ Customer ${customer.id} has no email address. Skipping email.`);
        }
      } catch (emailBlockError) {
        console.error('Email block error:', emailBlockError);
      }

      // Notify Customer
      await Notification.create({
        user_id: customer_id,
        type: 'success',
        message: `Your service request ${request.tracking_id} has been submitted successfully.`,
        related_resource_id: request.id,
        related_resource_type: 'service_request'
      });

      // Log activity
      await ActivityLog.create({
        user_id: req.user ? req.user.id : customer_id,
        action: 'Service Request Created',
        description: `Created service request ${request.tracking_id} - ${title}`,
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        metadata: { request_id: request.id, tracking_id: request.tracking_id }
      });

      res.status(201).json({
        success: true,
        message: 'Service request created successfully',
        request: {
          id: request.id,
          tracking_id: request.tracking_id,
          title: request.title,
          status: request.status,
          priority: request.priority,
          created_at: request.created_at
        }
      });

    } catch (error) {
      console.error('Create service request error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Update service request status
  updateServiceRequestStatus: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status, comments } = req.body;

      const request = await ServiceRequest.findByPk(id, {
        include: [
          { model: User, as: 'Customer', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: User, as: 'AssignedTo', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: Service, attributes: ['name'] },
          { model: Department, attributes: ['name', 'id'] }
        ]
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          error: 'Service request not found'
        });
      }

      // Store old status for comparison
      const oldStatus = request.status;

      // Update status
      const updates = { status };

      // If completing, set actual completion date
      if (status === 'Completed' && !request.actual_completion_date) {
        updates.actual_completion_date = new Date();
      }

      await request.update(updates);

      // Log status change
      await WorkflowLog.create({
        request_id: request.id,
        changed_by: req.user.id,
        previous_status: oldStatus,
        new_status: status,
        comments: comments || `Status updated from ${oldStatus} to ${status}`
      });

      // Send email notifications based on status change
      if (status === 'Approved' && oldStatus === 'Pending') {
        // Send approval notification to customer
        if (request.Customer && request.Customer.email) {
          await emailService.sendServiceRequestCreatedEmail(
            request.Customer.email,
            `${request.Customer.first_name} ${request.Customer.last_name}`,
            request.id,
            {
              service: request.Service?.name || 'Service',
              description: request.description,
              priority: request.priority,
              status: 'Approved'
            },
            req.user.email,
            req.user.first_name
          );
        }
      } else if (status === 'Rejected') {
        // Send rejection notification
        if (request.Customer && request.Customer.email) {
          await emailService.sendServiceRequestRejectedEmail(
            request.Customer.email,
            `${request.Customer.first_name} ${request.Customer.last_name}`,
            request.tracking_id,
            comments || 'No reason provided',
            request.Service?.name || 'Service'
          );
        }

        // Notify Customer in App
        await Notification.create({
          user_id: request.Customer.id,
          type: 'error',
          message: `Request ${request.tracking_id} was Rejected: ${comments || 'No reason provided'}`,
          related_resource_id: request.id,
          related_resource_type: 'service_request'
        });

      } else if (status === 'Completed' && request.Customer && request.Customer.email) {
        // Send completion notification
        // Fetch Dept Head Email for the Request's Department
        let completionAdminEmail = 'admin@galaxyitt.com';
        let completionAdminName = 'System Admin';
        let completionAdminId = null;

        // We need to fetch the Dept Head associated with request.Department
        // request.Department is loaded.
        if (request.Department) {
          const deptHead = await User.findOne({
            include: [{ model: Role, where: { name: 'Department Head' } }],
            where: { department_id: request.Department.id }
          });
          if (deptHead) {
            completionAdminEmail = deptHead.email;
            completionAdminName = `${deptHead.first_name} ${deptHead.last_name}`;
            completionAdminId = deptHead.id;
          }
        }

        // Send completion notification
        await emailService.sendRequestCompletedEmail(
          request.Customer.email,
          `${request.Customer.first_name} ${request.Customer.last_name}`,
          request.tracking_id,
          completionAdminEmail,
          completionAdminName,
          comments || '' // Pass completion note/comments
        );

        // Notify Customer in App
        await Notification.create({
          user_id: request.Customer.id,
          type: 'success',
          message: `Request ${request.tracking_id} Completed. Please check dashboard.`,
          related_resource_id: request.id,
          related_resource_type: 'service_request'
        });

        // Notify Dept Head in App
        if (completionAdminId) {
          await Notification.create({
            user_id: completionAdminId,
            type: 'success',
            message: `Request ${request.tracking_id} marked as Completed by ${req.user.first_name}.`,
            related_resource_id: request.id,
            related_resource_type: 'service_request'
          });
        }
      }

      // Log activity
      await ActivityLog.create({
        user_id: req.user.id,
        action: 'Status Update',
        description: `Updated status of request ${request.tracking_id} to ${status}`,
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        metadata: { request_id: request.id, tracking_id: request.tracking_id, old_status: oldStatus, new_status: status }
      });

      res.json({
        success: true,
        message: `Service request status updated to ${status}`,
        request: {
          id: request.id,
          tracking_id: request.tracking_id,
          status: request.status,
          updated_at: request.updated_at
        }
      });

    } catch (error) {
      console.error('Update service request status error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Assign service request
  assignServiceRequest: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { assigned_to } = req.body;

      const request = await ServiceRequest.findByPk(id, {
        include: [
          { model: User, as: 'Customer', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: Service, attributes: ['name'] }
        ]
      });

      if (!request) {
        return res.status(404).json({
          success: false,
          error: 'Service request not found'
        });
      }

      // Verify assigned user exists
      const assignedUser = await User.findByPk(assigned_to);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          error: 'Assigned user not found'
        });
      }

      // Update assignment
      await request.update({
        assigned_to,
        status: 'In Progress'
      });

      // Send email notifications to customer and assigned staff
      if (request.Customer && request.Customer.email) {
        // Notify customer about assignment (Non-blocking)
        // Notify customer about assignment (Non-blocking)
        emailService.sendRequestAssignedToCustomerEmail(
          request.Customer.email,
          `${request.Customer.first_name} ${request.Customer.last_name}`,
          request.tracking_id,
          request.Service?.name || 'Service',
          `${assignedUser.first_name} ${assignedUser.last_name}`
        ).catch(err => console.error('Background Email Error (Customer Assign):', err.message));

        // Notify Customer in App
        await Notification.create({
          user_id: request.Customer.id,
          type: 'info',
          message: `Your request ${request.tracking_id} is now In Progress (Assigned to ${assignedUser.first_name})`,
          related_resource_id: request.id,
          related_resource_type: 'service_request'
        });
      }

      // Notify assigned staff about the new request
      if (assignedUser.email) {
        // Parse documents for attachment
        let attachmentDocs = [];
        try {
          if (request.documents) {
            attachmentDocs = typeof request.documents === 'string'
              ? JSON.parse(request.documents)
              : request.documents;
          }
        } catch (e) {
          console.error('Error parsing docs for email', e);
        }

        emailService.sendRequestAssignedToStaffEmail(
          assignedUser.email,
          `${assignedUser.first_name} ${assignedUser.last_name}`,
          request.id,
          {
            service: request.Service?.name || 'Service',
            description: request.description,
            priority: request.priority,
            siteSurvey: request.is_site_survey_needed,
            hasAttachments: attachmentDocs.length > 0
          },
          `${request.Customer.first_name} ${request.Customer.last_name}`,
          attachmentDocs // Pass specific attachments
        ).catch(err => console.error('Background Email Error (Assign):', err.message));

        // Notify Staff in App
        await Notification.create({
          user_id: assignedUser.id,
          type: 'info',
          message: `New Assignment: Request ${request.tracking_id} (${request.priority})`,
          related_resource_id: request.id,
          related_resource_type: 'service_request'
        });
      }


      res.json({
        success: true,
        message: `Service request assigned to ${assignedUser.first_name} ${assignedUser.last_name}`,
        request: {
          id: request.id,
          tracking_id: request.tracking_id,
          assigned_to: request.assigned_to,
          status: request.status,
          updated_at: request.updated_at
        }
      });

    } catch (error) {
      console.error('Assign service request error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get service request statistics
  getServiceRequestStats: async (req, res) => {
    try {
      const where = {};

      // Filter based on role
      if (req.user.role === 'Customer') {
        where.customer_id = req.user.id;
      } else if (req.user.role === 'Department Head') {
        where.department_id = req.user.department_id;
      } else if (req.user.role === 'Staff/Engineer') {
        where.assigned_to = req.user.id;
      }

      const total = await ServiceRequest.count({ where });
      const submitted = await ServiceRequest.count({ where: { ...where, status: 'Submitted' } });
      const inProgress = await ServiceRequest.count({ where: { ...where, status: 'In Progress' } });
      const completed = await ServiceRequest.count({ where: { ...where, status: 'Completed' } });
      const pending = await ServiceRequest.count({ where: { ...where, status: 'Pending' } });
      const rejected = await ServiceRequest.count({ where: { ...where, status: 'Rejected' } });
      // Also separate Approved/Rejected if needed, but sticking to basic stats for now

      // Department-wise distribution (Only meaningful for Admin/DeptHead)
      let deptStats = {};
      if (req.user.role === 'Admin' || req.user.role === 'Department Head') {
        const departmentStats = await ServiceRequest.findAll({
          where: req.user.role === 'Department Head' ? { department_id: req.user.department_id } : {},
          include: [{ model: Department, attributes: ['name'] }],
          attributes: ['department_id'],
          group: ['department_id', 'Department.id']
        });

        for (const stat of departmentStats) {
          const deptName = stat.Department?.name || 'Unassigned';
          deptStats[deptName] = (deptStats[deptName] || 0) + 1;
        }
      }

      // Priority distribution
      const priorityStats = {
        High: await ServiceRequest.count({ where: { ...where, priority: 'High' } }),
        Medium: await ServiceRequest.count({ where: { ...where, priority: 'Medium' } }),
        Low: await ServiceRequest.count({ where: { ...where, priority: 'Low' } })
      };

      // Monthly trend (last 6 months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const monthlyTrend = await ServiceRequest.findAll({
        where: {
          ...where,
          created_at: {
            [Op.gte]: sixMonthsAgo
          }
        },
        attributes: [
          [Sequelize.fn('DATE_TRUNC', 'month', Sequelize.col('created_at')), 'month'],
          [Sequelize.fn('COUNT', '*'), 'count']
        ],
        group: [Sequelize.fn('DATE_TRUNC', 'month', Sequelize.col('created_at'))],
        order: [[Sequelize.fn('DATE_TRUNC', 'month', Sequelize.col('created_at')), 'ASC']]
      });

      res.json({
        success: true,
        stats: {
          total,
          submitted,
          in_progress: inProgress,
          completed,
          pending,
          rejected, // Add rejected stats
          department_stats: deptStats,
          priority_stats: priorityStats,
          monthly_trend: monthlyTrend.map(item => ({
            month: item.dataValues.month,
            count: parseInt(item.dataValues.count)
          }))
        }
      });

    } catch (error) {
      console.error('Get service request stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }
};

module.exports = serviceRequestController;
