const { User, Role, ServiceRequest, Ticket } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

const customerController = {
  // Get all customers (users with Customer role)
  getAllCustomers: async (req, res) => {
    try {
      const { status, search, page = 1, limit = 10 } = req.query;
      
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      if (!customerRole) {
        return res.status(500).json({ 
          success: false,
          error: 'System configuration error' 
        });
      }

      const where = { role_id: customerRole.id };
      const include = [];

      if (status === 'active') {
        where.is_active = true;
      } else if (status === 'inactive') {
        where.is_active = false;
      }

      if (search) {
        where[Op.or] = [
          { first_name: { [Op.iLike]: `%${search}%` } },
          { last_name: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { company_name: { [Op.iLike]: `%${search}%` } }
        ];
      }

      const offset = (page - 1) * limit;

      const { count, rows: customers } = await User.findAndCountAll({
        where,
        include,
        attributes: { exclude: ['password'] },
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['created_at', 'DESC']]
      });

      // Get additional stats for each customer
      const customersWithStats = await Promise.all(
        customers.map(async (customer) => {
          const totalRequests = await ServiceRequest.count({ 
            where: { customer_id: customer.id } 
          });
          
          const openRequests = await ServiceRequest.count({ 
            where: { 
              customer_id: customer.id,
              status: { [Op.notIn]: ['Completed', 'Cancelled'] }
            } 
          });

          const totalTickets = await Ticket.count({ 
            where: { customer_id: customer.id } 
          });

          const openTickets = await Ticket.count({ 
            where: { 
              customer_id: customer.id,
              status: { [Op.notIn]: ['Resolved', 'Closed'] }
            } 
          });

          return {
            id: customer.id,
            name: `${customer.first_name} ${customer.last_name}`,
            email: customer.email,
            phone: customer.phone,
            company: customer.company_name,
            address: customer.address,
            tax_id: customer.tax_id,
            status: customer.is_active ? 'Active' : 'Inactive',
            join_date: customer.created_at,
            total_requests: totalRequests,
            active_requests: openRequests,
            total_tickets: totalTickets,
            active_tickets: openTickets
          };
        })
      );

      res.json({
        success: true,
        count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        customers: customersWithStats
      });

    } catch (error) {
      console.error('Get all customers error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Get customer by ID
  getCustomerById: async (req, res) => {
    try {
      const { id } = req.params;

      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      const customer = await User.findOne({
        where: { 
          id,
          role_id: customerRole.id 
        },
        attributes: { exclude: ['password'] }
      });

      if (!customer) {
        return res.status(404).json({ 
          success: false,
          error: 'Customer not found' 
        });
      }

      // Get customer statistics
      const totalRequests = await ServiceRequest.count({ 
        where: { customer_id: id } 
      });
      
      const completedRequests = await ServiceRequest.count({ 
        where: { 
          customer_id: id,
          status: 'Completed'
        } 
      });

      const totalTickets = await Ticket.count({ 
        where: { customer_id: id } 
      });

      const resolvedTickets = await Ticket.count({ 
        where: { 
          customer_id: id,
          status: 'Resolved'
        } 
      });

      // Get recent requests
      const recentRequests = await ServiceRequest.findAll({
        where: { customer_id: id },
        limit: 5,
        order: [['created_at', 'DESC']],
        attributes: ['id', 'tracking_id', 'title', 'status', 'priority', 'created_at']
      });

      // Get recent tickets
      const recentTickets = await Ticket.findAll({
        where: { customer_id: id },
        limit: 5,
        order: [['created_at', 'DESC']],
        attributes: ['id', 'ticket_number', 'subject', 'status', 'priority', 'created_at']
      });

      res.json({
        success: true,
        customer: {
          id: customer.id,
          name: `${customer.first_name} ${customer.last_name}`,
          email: customer.email,
          phone: customer.phone,
          company: customer.company_name,
          address: customer.address,
          tax_id: customer.tax_id,
          status: customer.is_active ? 'Active' : 'Inactive',
          join_date: customer.created_at,
          last_login: customer.last_login,
          stats: {
            total_requests: totalRequests,
            completed_requests: completedRequests,
            total_tickets: totalTickets,
            resolved_tickets: resolvedTickets
          },
          recent_requests: recentRequests,
          recent_tickets: recentTickets
        }
      });

    } catch (error) {
      console.error('Get customer by ID error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Create new customer
  createCustomer: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { 
        email, 
        password, 
        first_name, 
        last_name, 
        phone, 
        company_name,
        address,
        tax_id 
      } = req.body;

      // Check if customer already exists
      const existingCustomer = await User.findOne({ where: { email } });
      if (existingCustomer) {
        return res.status(400).json({ 
          success: false,
          error: 'Customer already exists with this email' 
        });
      }

      // Get Customer role
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      if (!customerRole) {
        return res.status(500).json({ 
          success: false,
          error: 'System configuration error' 
        });
      }

      // In real app, hash password
      // For now, use a default password
      const defaultPassword = 'TempPassword123';

      // Create customer
      const customer = await User.create({
        email,
        password: defaultPassword, // In real app, hash this
        first_name,
        last_name,
        phone,
        company_name,
        address,
        tax_id,
        role_id: customerRole.id,
        is_active: true
      });

      res.status(201).json({
        success: true,
        message: 'Customer created successfully',
        customer: {
          id: customer.id,
          name: `${customer.first_name} ${customer.last_name}`,
          email: customer.email,
          company: customer.company_name,
          status: 'Active'
        }
      });

    } catch (error) {
      console.error('Create customer error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Update customer
  updateCustomer: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const updates = req.body;

      const customerRole = await Role.findOne({ where: { name: 'Customer' } });
      const customer = await User.findOne({
        where: { 
          id,
          role_id: customerRole.id 
        }
      });

      if (!customer) {
        return res.status(404).json({ 
          success: false,
          error: 'Customer not found' 
        });
      }

      // Don't allow updating role or password through this endpoint
      delete updates.role_id;
      delete updates.password;

      // Update customer
      await customer.update(updates);

      res.json({
        success: true,
        message: 'Customer updated successfully',
        customer: {
          id: customer.id,
          name: `${customer.first_name} ${customer.last_name}`,
          email: customer.email,
          company: customer.company_name,
          status: customer.is_active ? 'Active' : 'Inactive'
        }
      });

    } catch (error) {
      console.error('Update customer error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Get customer statistics
  getCustomerStats: async (req, res) => {
    try {
      const customerRole = await Role.findOne({ where: { name: 'Customer' } });

      const totalCustomers = await User.count({ 
        where: { role_id: customerRole.id } 
      });

      const activeCustomers = await User.count({ 
        where: { 
          role_id: customerRole.id,
          is_active: true 
        } 
      });

      const newThisMonth = await User.count({
        where: {
          role_id: customerRole.id,
          created_at: {
            [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      });

      // Get top customers by service requests
      const topCustomers = await User.findAll({
        where: { role_id: customerRole.id },
        include: [{
          model: ServiceRequest,
          attributes: [],
          required: false
        }],
        attributes: [
          'id',
          'first_name',
          'last_name',
          'company_name',
          [sequelize.fn('COUNT', sequelize.col('ServiceRequests.id')), 'request_count']
        ],
        group: ['User.id'],
        order: [[sequelize.fn('COUNT', sequelize.col('ServiceRequests.id')), 'DESC']],
        limit: 5
      });

      res.json({
        success: true,
        stats: {
          total: totalCustomers,
          active: activeCustomers,
          new_this_month: newThisMonth,
          top_customers: topCustomers.map(customer => ({
            id: customer.id,
            name: `${customer.first_name} ${customer.last_name}`,
            company: customer.company_name,
            request_count: customer.dataValues.request_count
          }))
        }
      });

    } catch (error) {
      console.error('Get customer stats error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  }
};

module.exports = customerController;
