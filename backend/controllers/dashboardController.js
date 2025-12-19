const {
  User,
  ServiceRequest,
  Department,
  Service,
  Invoice,
  Role
} = require('../models');
const { Op, Sequelize } = require('sequelize');
const { sequelize } = require('../config/database');

const dashboardController = {
  // Get overview statistics
  getOverviewStats: async (req, res) => {
    try {
      // Total service requests
      const totalRequests = await ServiceRequest.count();

      // Total users (all roles)
      const totalUsers = await User.count();

      // Active requests (not completed or cancelled)
      const activeRequests = await ServiceRequest.count({
        where: {
          status: { [Op.notIn]: ['Completed', 'Cancelled'] }
        }
      });

      // Completed requests
      const completedRequests = await ServiceRequest.count({
        where: { status: 'Completed' }
      });

      // Active customers
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      let activeCustomers = 0;
      if (customerRole) {
        activeCustomers = await User.count({
          where: {
            role_id: customerRole.id,
            is_active: true
          }
        });
      }

      // Total revenue (from invoices)
      const revenueStats = await Invoice.findOne({
        attributes: [
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'total_revenue'],
          [sequelize.fn('SUM', sequelize.literal("CASE WHEN status = 'Paid' THEN total_amount ELSE 0 END")), 'received_revenue'],
          [sequelize.fn('SUM', sequelize.literal("CASE WHEN status = 'Pending' THEN total_amount ELSE 0 END")), 'pending_revenue']
        ]
      });

      // Monthly growth (requests this month vs last month)
      const now = new Date();
      const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      const thisMonthRequests = await ServiceRequest.count({
        where: {
          created_at: { [Op.gte]: startOfThisMonth }
        }
      });

      const lastMonthRequests = await ServiceRequest.count({
        where: {
          created_at: {
            [Op.between]: [startOfLastMonth, endOfLastMonth]
          }
        }
      });

      const monthlyGrowth = lastMonthRequests > 0
        ? ((thisMonthRequests - lastMonthRequests) / lastMonthRequests) * 100
        : 0;

      // Average customer rating (from feedback)
      const feedbackStats = await sequelize.models.Feedback.findOne({
        attributes: [
          [sequelize.fn('AVG', sequelize.col('rating')), 'avg_rating'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_feedback']
        ]
      });

      res.json({
        success: true,
        stats: {
          total_requests: totalRequests,
          total_users: totalUsers,
          active_requests: activeRequests,
          completed_requests: completedRequests,
          open_tickets: 0, // Hardcoded to 0 as tickets are removed
          active_customers: activeCustomers,
          total_revenue: parseFloat(revenueStats?.dataValues.total_revenue || 0).toFixed(2),
          received_revenue: parseFloat(revenueStats?.dataValues.received_revenue || 0).toFixed(2),
          pending_revenue: parseFloat(revenueStats?.dataValues.pending_revenue || 0).toFixed(2),
          monthly_growth: parseFloat(monthlyGrowth).toFixed(1),
          avg_rating: parseFloat(feedbackStats?.dataValues.avg_rating || 0).toFixed(1),
          total_feedback: parseInt(feedbackStats?.dataValues.total_feedback || 0)
        }
      });

    } catch (error) {
      console.error('Get overview stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get department statistics
  getDepartmentStats: async (req, res) => {
    try {
      const { department } = req.query;
      const where = {};

      if (department) {
        // Handle partial match or specific department mapping
        // 'Network' query matches 'Network and Data Center'
        where.name = { [Op.iLike]: `%${department}%` };
      }

      const departments = await Department.findAll({
        where,
        include: [
          {
            model: ServiceRequest,
            attributes: [],
            required: false
          },
          {
            model: Service,
            attributes: [],
            required: false
          },
          {
            model: User,
            where: { is_active: true },
            attributes: [],
            required: false
          }
        ],
        attributes: [
          'id',
          'name',
          [sequelize.fn('COUNT', Sequelize.col('ServiceRequests.id')), 'total_requests'],
          [sequelize.fn('COUNT', sequelize.literal('CASE WHEN "ServiceRequests"."status" = \'Completed\' THEN 1 END')), 'completed_requests'],
          [sequelize.fn('COUNT', Sequelize.col('Services.id')), 'total_services'],
          [sequelize.fn('COUNT', Sequelize.col('Users.id')), 'staff_count']
        ],
        group: ['Department.id'],
        order: [['name', 'ASC']]
      });

      // Calculate SLA compliance for each department
      const departmentStats = await Promise.all(
        departments.map(async (dept) => {
          const completedRequests = await ServiceRequest.findAll({
            where: {
              department_id: dept.id,
              status: 'Completed'
            },
            include: [{ model: Service }]
          });

          let slaMet = 0;
          completedRequests.forEach(request => {
            if (request.Service && request.actual_completion_date && request.created_at) {
              const startDate = new Date(request.created_at);
              const completionDate = new Date(request.actual_completion_date);
              const slaDays = request.Service.sla_days || 7;
              const actualDays = Math.ceil((completionDate - startDate) / (1000 * 60 * 60 * 24));

              if (actualDays <= slaDays) {
                slaMet++;
              }
            }
          });

          const slaCompliance = completedRequests.length > 0
            ? (slaMet / completedRequests.length) * 100
            : 0;

          return {
            id: dept.id,
            name: dept.name,
            total_requests: parseInt(dept.dataValues.total_requests) || 0,
            completed_requests: parseInt(dept.dataValues.completed_requests) || 0,
            total_services: parseInt(dept.dataValues.total_services) || 0,
            staff_count: parseInt(dept.dataValues.staff_count) || 0,
            sla_compliance: parseFloat(slaCompliance).toFixed(2)
          };
        })
      );

      res.json({
        success: true,
        stats: departmentStats
      });

    } catch (error) {
      console.error('Get department stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get recent activities
  getRecentActivities: async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 10;

      // Get recent service requests
      const recentRequests = await ServiceRequest.findAll({
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['first_name', 'last_name']
          },
          {
            model: Service,
            attributes: ['name']
          }
        ],
        limit: Math.min(limit, 5),
        order: [['created_at', 'DESC']],
        attributes: ['id', 'tracking_id', 'title', 'status', 'created_at']
      });

      // Get recent customers
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      let recentCustomers = [];
      if (customerRole) {
        recentCustomers = await User.findAll({
          where: { role_id: customerRole.id },
          limit: Math.min(limit, 5),
          order: [['created_at', 'DESC']],
          attributes: ['id', 'first_name', 'last_name', 'email', 'company_name', 'created_at']
        });
      }

      const activities = [
        ...recentRequests.map(request => ({
          id: request.id,
          type: 'service_request',
          title: `New service request: ${request.title}`,
          description: `${request.Customer?.first_name || 'Customer'} ${request.Customer?.last_name || ''} submitted a request for ${request.Service?.name || 'Service'}`,
          timestamp: request.created_at,
          metadata: {
            tracking_id: request.tracking_id,
            status: request.status
          }
        })),
        ...recentCustomers.map(customer => ({
          id: customer.id,
          type: 'customer_registration',
          title: `New customer registered: ${customer.company_name}`,
          description: `${customer.first_name} ${customer.last_name} from ${customer.company_name} registered`,
          timestamp: customer.created_at,
          metadata: {
            email: customer.email,
            company: customer.company_name
          }
        }))
      ];

      // Sort by timestamp and limit
      activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      activities.splice(limit);

      res.json({
        success: true,
        activities
      });

    } catch (error) {
      console.error('Get recent activities error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get performance metrics
  getPerformanceMetrics: async (req, res) => {
    try {
      // SLA Compliance
      const completedRequests = await ServiceRequest.findAll({
        where: { status: 'Completed' },
        include: [{ model: Service }]
      });

      let slaMet = 0;
      completedRequests.forEach(request => {
        if (request.Service && request.actual_completion_date && request.created_at) {
          const startDate = new Date(request.created_at);
          const completionDate = new Date(request.actual_completion_date);
          const slaDays = request.Service.sla_days || 7;
          const actualDays = Math.ceil((completionDate - startDate) / (1000 * 60 * 60 * 24));

          if (actualDays <= slaDays) {
            slaMet++;
          }
        }
      });

      const slaCompliance = completedRequests.length > 0
        ? (slaMet / completedRequests.length) * 100
        : 0;

      // Customer Satisfaction Score (CSAT)
      const feedbackStats = await sequelize.models.Feedback.findOne({
        attributes: [
          [sequelize.fn('AVG', sequelize.col('rating')), 'avg_rating'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_feedback']
        ]
      });

      const customerSatisfaction = parseFloat(feedbackStats?.dataValues.avg_rating || 0);

      // Revenue Growth (month over month)
      const now = new Date();
      const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      const thisMonthRevenue = await Invoice.sum('total_amount', {
        where: {
          created_at: { [Op.gte]: startOfThisMonth },
          status: 'Paid'
        }
      });

      const lastMonthRevenue = await Invoice.sum('total_amount', {
        where: {
          created_at: {
            [Op.between]: [startOfLastMonth, endOfLastMonth]
          },
          status: 'Paid'
        }
      });

      const revenueGrowth = lastMonthRevenue > 0
        ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
        : 0;

      // Customer Retention Rate
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      let customerRetention = 0;
      if (customerRole) {
        const totalCustomers = await User.count({
          where: { role_id: customerRole.id }
        });

        const activeCustomers = await User.count({
          where: {
            role_id: customerRole.id,
            is_active: true,
            last_login: { [Op.gte]: new Date(new Date().setDate(new Date().getDate() - 30)) }
          }
        });

        customerRetention = totalCustomers > 0
          ? (activeCustomers / totalCustomers) * 100
          : 0;
      }

      res.json({
        success: true,
        metrics: {
          sla_compliance: parseFloat(slaCompliance).toFixed(2),
          first_contact_resolution: 0, // Mocked as tickets removed
          avg_response_time: `0 hours`,
          customer_satisfaction: parseFloat(customerSatisfaction).toFixed(1),
          revenue_growth: parseFloat(revenueGrowth).toFixed(2),
          customer_retention: parseFloat(customerRetention).toFixed(2)
        }
      });

    } catch (error) {
      console.error('Get performance metrics error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },
  // Get department head statistics
  getDepartmentHeadStats: async (req, res) => {
    try {
      const { department } = req.query;

      if (!department) {
        return res.status(400).json({
          success: false,
          error: 'Department name is required'
        });
      }

      // Find the department
      const dept = await Department.findOne({
        where: { name: { [Op.iLike]: `%${department}%` } }
      });

      if (!dept) {
        return res.status(404).json({
          success: false,
          error: 'Department not found'
        });
      }

      // Staff stats
      const totalStaff = await User.count({
        where: { department_id: dept.id }
      });

      const activeStaff = await User.count({
        where: {
          department_id: dept.id,
          is_active: true
        }
      });

      const inactiveStaff = totalStaff - activeStaff;

      // Request stats
      const totalRequests = await ServiceRequest.count({
        where: { department_id: dept.id }
      });

      const assignedRequests = await ServiceRequest.count({
        where: {
          department_id: dept.id,
          assigned_to: { [Op.not]: null }
        }
      });

      const pendingAssignmentRequests = await ServiceRequest.count({
        where: {
          department_id: dept.id,
          assigned_to: null,
          status: { [Op.not]: 'Completed' } // Only count active pending assignment
        }
      });

      // Recent requests
      const recentRequests = await ServiceRequest.findAll({
        where: { department_id: dept.id },
        limit: 5,
        order: [['created_at', 'DESC']],
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['first_name', 'last_name']
          },
          {
            model: User,
            as: 'AssignedTo',
            attributes: ['first_name', 'last_name']
          }
        ],
        attributes: ['id', 'tracking_id', 'title', 'status', 'priority', 'created_at']
      });

      res.json({
        success: true,
        stats: {
          total_staff: totalStaff,
          active_staff: activeStaff,
          inactive_staff: inactiveStaff,
          total_requests: totalRequests,
          assigned_requests: assignedRequests,
          pending_assignment_requests: pendingAssignmentRequests
        },
        recent_requests: recentRequests
      });

    } catch (error) {
      console.error('Get department head stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get staff statistics
  getStaffStats: async (req, res) => {
    try {
      const userId = req.user.id; // From auth token

      // Total assigned requests
      const totalAssigned = await ServiceRequest.count({
        where: { assigned_to: userId }
      });

      // Total completed requests
      const totalCompleted = await ServiceRequest.count({
        where: {
          assigned_to: userId,
          status: 'Completed'
        }
      });

      // Pending review requests (Submitted status usually implies review needed)
      const pendingReview = await ServiceRequest.count({
        where: {
          assigned_to: userId,
          status: 'Submitted'
        }
      });

      // Recent requests assigned to staff
      const recentRequests = await ServiceRequest.findAll({
        where: { assigned_to: userId },
        limit: 5,
        order: [['updated_at', 'DESC']], // Recently updated
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['first_name', 'last_name']
          }
        ],
        attributes: ['id', 'tracking_id', 'title', 'status', 'priority', 'created_at', 'updated_at']
      });

      res.json({
        success: true,
        stats: {
          total_assigned_requests: totalAssigned,
          total_completed_requests: totalCompleted,
          pending_review_requests: pendingReview
        },
        recent_requests: recentRequests
      });

    } catch (error) {
      console.error('Get staff stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }
};

module.exports = dashboardController;
