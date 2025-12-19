const { Service, Department, ServiceRequest, Feedback } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { sequelize, Sequelize } = require('../config/database');

const serviceController = {
  // Get all services
  getAllServices: async (req, res) => {
    try {
      const { department, is_active, search } = req.query;

      const where = {};
      const include = [{ model: Department, attributes: ['id', 'name'] }];

      if (department) {
        include[0].where = { name: department };
      }

      if (is_active !== undefined) {
        where.is_active = is_active === 'true';
      }

      if (search) {
        where[Op.or] = [
          { name: { [Op.iLike]: `%${search}%` } },
          { description: { [Op.iLike]: `%${search}%` } }
        ];
      }

      const services = await Service.findAll({
        where,
        include,
        order: [['name', 'ASC']]
      });

      // Get service statistics
      const servicesWithStats = await Promise.all(
        services.map(async (service) => {
          const totalRequests = await ServiceRequest.count({
            where: { service_id: service.id }
          });

          const completedRequests = await ServiceRequest.count({
            where: {
              service_id: service.id,
              status: 'Completed'
            }
          });

          // Calculate average rating
          const feedback = await Feedback.findAll({
            where: { request_id: { [Op.in]: Sequelize.literal(`(SELECT id FROM service_requests WHERE service_id = ${service.id})`) } },
            attributes: [[Sequelize.fn('AVG', Sequelize.col('rating')), 'avg_rating']]
          });

          const avgRating = feedback[0]?.dataValues.avg_rating || 0;

          return {
            id: service.id,
            name: service.name,
            description: service.description,
            department: service.Department,
            sla_days: service.sla_days,
            base_price: service.base_price,
            is_active: service.is_active,
            stats: {
              total_requests: totalRequests,
              completed_requests: completedRequests,
              avg_rating: parseFloat(avgRating).toFixed(1)
            }
          };
        })
      );

      res.json({
        success: true,
        count: services.length,
        services: servicesWithStats
      });

    } catch (error) {
      console.error('Get all services error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get service by ID
  getServiceById: async (req, res) => {
    try {
      const { id } = req.params;

      const service = await Service.findByPk(id, {
        include: [
          { model: Department, attributes: ['id', 'name', 'description'] }
        ]
      });

      if (!service) {
        return res.status(404).json({
          success: false,
          error: 'Service not found'
        });
      }

      // Get service statistics
      const totalRequests = await ServiceRequest.count({
        where: { service_id: id }
      });

      const completedRequests = await ServiceRequest.count({
        where: {
          service_id: id,
          status: 'Completed'
        }
      });

      const activeRequests = await ServiceRequest.count({
        where: {
          service_id: id,
          status: { [Op.notIn]: ['Completed', 'Cancelled'] }
        }
      });

      // Get recent requests
      const recentRequests = await ServiceRequest.findAll({
        where: { service_id: id },
        include: [
          {
            model: User,
            as: 'Customer',
            attributes: ['first_name', 'last_name', 'company_name']
          }
        ],
        limit: 5,
        order: [['created_at', 'DESC']],
        attributes: ['id', 'tracking_id', 'status', 'priority', 'created_at']
      });

      // Get feedback statistics
      const feedbackStats = await Feedback.findAll({
        where: { request_id: { [Op.in]: Sequelize.literal(`(SELECT id FROM service_requests WHERE service_id = ${id})`) } },
        attributes: [
          [Sequelize.fn('AVG', Sequelize.col('rating')), 'avg_rating'],
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'total_feedback']
        ]
      });

      const avgRating = feedbackStats[0]?.dataValues.avg_rating || 0;
      const totalFeedback = feedbackStats[0]?.dataValues.total_feedback || 0;

      // Get rating distribution
      const ratingDistribution = await Feedback.findAll({
        where: { request_id: { [Op.in]: Sequelize.literal(`(SELECT id FROM service_requests WHERE service_id = ${id})`) } },
        attributes: [
          'rating',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['rating'],
        order: [['rating', 'DESC']]
      });

      res.json({
        success: true,
        service: {
          id: service.id,
          name: service.name,
          description: service.description,
          department: service.Department,
          sla_days: service.sla_days,
          base_price: service.base_price,
          is_active: service.is_active,
          created_at: service.created_at,
          stats: {
            total_requests: totalRequests,
            completed_requests: completedRequests,
            active_requests: activeRequests,
            avg_rating: parseFloat(avgRating).toFixed(1),
            total_feedback: parseInt(totalFeedback)
          },
          rating_distribution: ratingDistribution.map(item => ({
            rating: item.rating,
            count: parseInt(item.dataValues.count)
          })),
          recent_requests: recentRequests
        }
      });

    } catch (error) {
      console.error('Get service by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Create new service
  createService: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, department_id, sla_days, base_price } = req.body;

      // Verify department exists
      const department = await Department.findByPk(department_id);
      if (!department) {
        return res.status(404).json({
          success: false,
          error: 'Department not found'
        });
      }

      // Check if service already exists
      const existingService = await Service.findOne({ where: { name } });
      if (existingService) {
        return res.status(400).json({
          success: false,
          error: 'Service already exists'
        });
      }

      const service = await Service.create({
        name,
        description,
        department_id,
        sla_days: sla_days || 7,
        base_price: base_price || 0,
        is_active: true
      });

      res.status(201).json({
        success: true,
        message: 'Service created successfully',
        service
      });

    } catch (error) {
      console.error('Create service error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Update service
  updateService: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const updates = req.body;

      const service = await Service.findByPk(id);
      if (!service) {
        return res.status(404).json({
          success: false,
          error: 'Service not found'
        });
      }

      // If changing name, check for conflicts
      if (updates.name && updates.name !== service.name) {
        const existingService = await Service.findOne({ where: { name: updates.name } });
        if (existingService) {
          return res.status(400).json({
            success: false,
            error: 'Service name already exists'
          });
        }
      }

      // If changing department, verify it exists
      if (updates.department_id) {
        const department = await Department.findByPk(updates.department_id);
        if (!department) {
          return res.status(404).json({
            success: false,
            error: 'Department not found'
          });
        }
      }

      await service.update(updates);

      res.json({
        success: true,
        message: 'Service updated successfully',
        service
      });

    } catch (error) {
      console.error('Update service error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get service statistics
  getServiceStats: async (req, res) => {
    try {
      const totalServices = await Service.count();
      const activeServices = await Service.count({ where: { is_active: true } });
      const inactiveServices = await Service.count({ where: { is_active: false } });

      // Department-wise distribution
      const servicesByDepartment = await Service.findAll({
        include: [{ model: Department, attributes: ['name'] }],
        attributes: ['department_id'],
        group: ['department_id', 'Department.id']
      });

      const deptStats = {};
      for (const service of servicesByDepartment) {
        const deptName = service.Department?.name || 'Unassigned';
        deptStats[deptName] = (deptStats[deptName] || 0) + 1;
      }

      // Top services by requests
      const topServices = await Service.findAll({
        include: [
          {
            model: ServiceRequest,
            attributes: [],
            required: false
          },
          {
            model: Department,
            attributes: ['name']
          }
        ],
        attributes: [
          'id',
          'name',
          [Sequelize.fn('COUNT', Sequelize.col('ServiceRequests.id')), 'request_count']
        ],
        group: ['Service.id', 'Department.id'],
        order: [[Sequelize.fn('COUNT', Sequelize.col('ServiceRequests.id')), 'DESC']],
        limit: 5
      });

      // Service performance (average completion time)
      const servicePerformance = await Service.findAll({
        include: [
          {
            model: ServiceRequest,
            where: { status: 'Completed' },
            attributes: [],
            required: false
          }
        ],
        attributes: [
          'id',
          'name',
          'sla_days',
          [Sequelize.fn('AVG', Sequelize.literal("EXTRACT(DAY FROM (service_requests.actual_completion_date - service_requests.created_at))")), 'avg_completion_days']
        ],
        group: ['Service.id'],
        having: Sequelize.where(
          Sequelize.fn('COUNT', Sequelize.col('ServiceRequests.id')),
          '>',
          0
        ),
        limit: 10
      });

      res.json({
        success: true,
        stats: {
          total: totalServices,
          active: activeServices,
          inactive: inactiveServices,
          by_department: deptStats,
          top_services: topServices.map(service => ({
            id: service.id,
            name: service.name,
            department: service.Department?.name,
            request_count: parseInt(service.dataValues.request_count) || 0
          })),
          service_performance: servicePerformance.map(service => ({
            id: service.id,
            name: service.name,
            sla_days: service.sla_days,
            avg_completion_days: parseFloat(service.dataValues.avg_completion_days || 0).toFixed(1)
          }))
        }
      });

    } catch (error) {
      console.error('Get service stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }
};

module.exports = serviceController;
