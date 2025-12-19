const { Department, ServiceRequest, User, Service } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

const departmentController = {
  // Get all departments
  getAllDepartments: async (req, res) => {
    try {
      const departments = await Department.findAll({
        order: [['name', 'ASC']]
      });

      res.json({
        success: true,
        count: departments.length,
        departments
      });

    } catch (error) {
      console.error('Get all departments error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Get department by ID
  getDepartmentById: async (req, res) => {
    try {
      const { id } = req.params;

      const department = await Department.findByPk(id, {
        include: [
          {
            model: Service,
            attributes: ['id', 'name', 'description', 'is_active']
          }
        ]
      });

      if (!department) {
        return res.status(404).json({ 
          success: false,
          error: 'Department not found' 
        });
      }

      res.json({
        success: true,
        department
      });

    } catch (error) {
      console.error('Get department by ID error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Get department statistics
  getDepartmentStats: async (req, res) => {
    try {
      const { id } = req.params;

      const department = await Department.findByPk(id);
      if (!department) {
        return res.status(404).json({ 
          success: false,
          error: 'Department not found' 
        });
      }

      // Get department staff count
      const staffCount = await User.count({
        where: { department_id: id, is_active: true }
      });

      // Get active service requests
      const activeRequests = await ServiceRequest.count({
        where: { 
          department_id: id,
          status: { [Op.notIn]: ['Completed', 'Cancelled'] }
        }
      });

      // Get completed requests this month
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const completedThisMonth = await ServiceRequest.count({
        where: { 
          department_id: id,
          status: 'Completed',
          actual_completion_date: { [Op.gte]: startOfMonth }
        }
      });

      // Get total services offered by department
      const totalServices = await Service.count({
        where: { 
          department_id: id,
          is_active: true 
        }
      });

      // Calculate SLA compliance
      const completedRequests = await ServiceRequest.findAll({
        where: { 
          department_id: id,
          status: 'Completed'
        },
        include: [{ model: Service }]
      });

      let slaMet = 0;
      let totalCompleted = completedRequests.length;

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

      const slaCompliance = totalCompleted > 0 ? (slaMet / totalCompleted) * 100 : 0;

      // Get monthly performance
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const monthlyPerformance = await ServiceRequest.findAll({
        where: {
          department_id: id,
          created_at: { [Op.gte]: sixMonthsAgo }
        },
        attributes: [
          [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at')), 'month'],
          [sequelize.fn('COUNT', '*'), 'total_requests'],
          [sequelize.fn('SUM', sequelize.literal("CASE WHEN status = 'Completed' THEN 1 ELSE 0 END")), 'completed_requests']
        ],
        group: [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at'))],
        order: [[sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at')), 'ASC']]
      });

      res.json({
        success: true,
        stats: {
          department: department.name,
          staff_count: staffCount,
          active_requests: activeRequests,
          completed_this_month: completedThisMonth,
          total_services: totalServices,
          sla_compliance: parseFloat(slaCompliance.toFixed(2)),
          monthly_performance: monthlyPerformance.map(item => ({
            month: item.dataValues.month,
            total_requests: parseInt(item.dataValues.total_requests) || 0,
            completed_requests: parseInt(item.dataValues.completed_requests) || 0
          }))
        }
      });

    } catch (error) {
      console.error('Get department stats error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Create new department
  createDepartment: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description } = req.body;

      // Check if department already exists
      const existingDepartment = await Department.findOne({ where: { name } });
      if (existingDepartment) {
        return res.status(400).json({ 
          success: false,
          error: 'Department already exists' 
        });
      }

      const department = await Department.create({
        name,
        description
      });

      res.status(201).json({
        success: true,
        message: 'Department created successfully',
        department
      });

    } catch (error) {
      console.error('Create department error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Update department
  updateDepartment: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { name, description } = req.body;

      const department = await Department.findByPk(id);
      if (!department) {
        return res.status(404).json({ 
          success: false,
          error: 'Department not found' 
        });
      }

      // Check if new name conflicts with existing department
      if (name && name !== department.name) {
        const existingDepartment = await Department.findOne({ where: { name } });
        if (existingDepartment) {
          return res.status(400).json({ 
            success: false,
            error: 'Department name already exists' 
          });
        }
      }

      await department.update({ name, description });

      res.json({
        success: true,
        message: 'Department updated successfully',
        department
      });

    } catch (error) {
      console.error('Update department error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Get department dashboard data
  getDepartmentDashboard: async (req, res) => {
    try {
      const { id } = req.params;

      const department = await Department.findByPk(id);
      if (!department) {
        return res.status(404).json({ 
          success: false,
          error: 'Department not found' 
        });
      }

      // Get department staff
      const staff = await User.findAll({
        where: { 
          department_id: id,
          is_active: true 
        },
        attributes: ['id', 'first_name', 'last_name', 'email', 'role_id'],
        limit: 10
      });

      // Get recent service requests
      const recentRequests = await ServiceRequest.findAll({
        where: { department_id: id },
        include: [
          { 
            model: User, 
            as: 'Customer',
            attributes: ['first_name', 'last_name', 'company_name']
          },
          {
            model: Service,
            attributes: ['name']
          }
        ],
        limit: 10,
        order: [['created_at', 'DESC']]
      });

      // Get active services
      const activeServices = await Service.findAll({
        where: { 
          department_id: id,
          is_active: true 
        },
        attributes: ['id', 'name', 'description', 'base_price'],
        limit: 10
      });

      // Get performance metrics
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));

      const monthlyRequests = await ServiceRequest.count({
        where: { 
          department_id: id,
          created_at: { [Op.gte]: startOfMonth }
        }
      });

      const weeklyRequests = await ServiceRequest.count({
        where: { 
          department_id: id,
          created_at: { [Op.gte]: startOfWeek }
        }
      });

      const pendingRequests = await ServiceRequest.count({
        where: { 
          department_id: id,
          status: { [Op.in]: ['Submitted', 'Pending'] }
        }
      });

      res.json({
        success: true,
        dashboard: {
          department: department.name,
          description: department.description,
          staff_count: staff.length,
          monthly_requests: monthlyRequests,
          weekly_requests: weeklyRequests,
          pending_requests: pendingRequests,
          recent_requests: recentRequests.map(request => ({
            id: request.id,
            tracking_id: request.tracking_id,
            customer: request.Customer,
            service: request.Service.name,
            status: request.status,
            priority: request.priority,
            created_at: request.created_at
          })),
          active_services: activeServices,
          staff: staff.map(member => ({
            id: member.id,
            name: `${member.first_name} ${member.last_name}`,
            email: member.email,
            role_id: member.role_id
          }))
        }
      });

    } catch (error) {
      console.error('Get department dashboard error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  }
};

module.exports = departmentController;
