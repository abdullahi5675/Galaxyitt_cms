const { User, Role, Department, ActivityLog } = require('../models');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const emailService = require('../utils/emailService');

const userController = {
  // Get all users
  getAllUsers: async (req, res) => {
    try {
      const { role, status, department, page = 1, limit = 10 } = req.query;

      const where = {};
      const include = [
        { model: Role, attributes: ['name'] },
        { model: Department, attributes: ['name'] }
      ];

      if (role) {
        // Handle role name filtering
        include[0].where = { name: role };
      }

      if (status) {
        where.is_active = status === 'active';
      }

      if (department) {
        // Support searching by Name OR ID if it's a number
        if (!isNaN(department)) {
          where.department_id = parseInt(department);
        } else {
          include[1].where = { name: department };
        }
      }

      const offset = (page - 1) * limit;

      const { count, rows: users } = await User.findAndCountAll({
        where,
        include,
        attributes: { exclude: ['password'] },
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['created_at', 'DESC']]
      });

      res.json({
        success: true,
        count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        users: users.map(user => ({
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone,
          company_name: user.company_name,
          role: user.Role?.name,
          department: user.Department?.name,
          is_active: user.is_active,
          created_at: user.created_at,
          updated_at: user.updated_at
        }))
      });

    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get user by ID
  getUserById: async (req, res) => {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id, {
        include: [
          { model: Role, attributes: ['name', 'permissions'] },
          { model: Department, attributes: ['name', 'description'] },
          {
            model: User,
            as: 'AccountOfficer',
            attributes: ['id', 'first_name', 'last_name', 'email']
          }
        ],
        attributes: { exclude: ['password'] }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone,
          company_name: user.company_name,
          address: user.address,
          tax_id: user.tax_id,
          role: user.Role?.name,
          department: user.Department?.name,
          account_officer: user.AccountOfficer,
          is_active: user.is_active,
          created_at: user.created_at,
          updated_at: user.updated_at
        }
      });

    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Create new user
  createUser: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.warn('❌ User creation validation errors:', errors.array());
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const {
        email,
        password,
        first_name,
        last_name,
        phone,
        company_name,
        role_id,
        department_id,
        account_officer_id
      } = req.body;

      // START SECURITY EXTENSION
      // If the creator is a Department Head, enforce restrictions
      if (req.user && req.user.Role && req.user.Role.name === 'Department Head') {
        // Restriction 1: Can only create Staff/Engineer (ID 2)
        // We might also allow Office User (ID 6) later if needed, but strict for now.
        const ALLOWED_ROLE_ID = 3;
        if (parseInt(role_id) !== ALLOWED_ROLE_ID) {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Department Heads can only create Staff/Engineer accounts.'
          });
        }

        // Restriction 2: Must create in their own department
        if (parseInt(department_id) !== req.user.department_id) {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: You can only create staff for your own department.'
          });
        }
      }
      // END SECURITY EXTENSION
      console.log('📝 Creating user:', { email, first_name, last_name, role_id, department_id });

      // Check if user already exists
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'User already exists with this email'
        });
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Create user
      const user = await User.create({
        email,
        password: hashedPassword,
        first_name,
        last_name,
        phone,
        company_name,
        role_id,
        department_id,
        account_officer_id,
        is_active: true,
        // Force password change for internal users created by admin
        // Initial guess, will be refined below
        must_change_password: false
      });

      // Fetch role to determine if password change is needed
      const role = await Role.findByPk(role_id);

      if (role && role.name !== 'Customer') {
        user.must_change_password = true;
        await user.save();
      }

      // Get department name for email
      const department = await Department.findByPk(department_id);

      // Send email notification for staff/user account creation
      if (role && (role.name === 'Staff/Engineer' || role.name === 'Department Head' || role.name === 'Finance/Admin' || role.name === 'Office User')) {
        const createdBy = req.user ? `${req.user.first_name} ${req.user.last_name}` : 'System Admin';
        try {
          let emailResult;

          if (role.name === 'Department Head') {
            // Send specific admin credentials email for Department Heads
            emailResult = await emailService.sendAdminCredentialsEmail(
              email,
              `${first_name} ${last_name}`,
              password,
              department?.name || 'N/A'
            );
          } else {
            // Send standard staff credentials email for others
            emailResult = await emailService.sendStaffCredentialsEmail(
              email,
              `${first_name} ${last_name}`,
              password,
              department?.name || 'N/A',
              createdBy
            );
          }

          if (emailResult.success) {
            console.log(`✅ Credentials email sent to ${email}`);
          } else {
            console.warn(`⚠️ Failed to send credentials email: ${emailResult.error}`);
          }
        } catch (emailError) {
          console.error('❌ Error sending credentials email:', emailError.message);
        }
      }

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role_id: user.role_id,
          department_id: user.department_id,
          is_active: user.is_active
        }
      });

    } catch (error) {
      console.error('❌ Create user error:', error.message);
      console.error('Stack:', error.stack);
      res.status(500).json({
        success: false,
        error: error.message || 'Server error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  },

  // Update user
  updateUser: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const updates = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Don't allow updating password through this endpoint
      if (updates.password) {
        delete updates.password;
      }

      // Update user
      await user.update(updates);

      // Log activity
      await ActivityLog.create({
        user_id: req.user ? req.user.id : user.id, // If admin updates, log admin id, else user id
        action: 'User Update',
        description: `User updated profile for ${user.email}`,
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      res.json({
        success: true,
        message: 'User updated successfully',
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          is_active: user.is_active,
          updated_at: user.updated_at
        }
      });

    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Delete user
  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Don't allow deleting admin users
      const role = await Role.findByPk(user.role_id);
      if (role?.name === 'Admin') {
        return res.status(403).json({
          success: false,
          error: 'Cannot delete admin user'
        });
      }

      // Hard delete (permanently remove)
      await user.destroy();

      res.json({
        success: true,
        message: 'User deleted permanently'
      });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get user statistics
  getUserStats: async (req, res) => {
    try {
      const totalUsers = await User.count();
      const activeUsers = await User.count({ where: { is_active: true } });
      const inactiveUsers = await User.count({ where: { is_active: false } });

      // Count by role
      const usersByRole = await User.findAll({
        include: [{ model: Role, attributes: ['name'] }],
        attributes: ['role_id'],
        group: ['role_id', 'Role.id']
      });

      const roleStats = {};
      for (const user of usersByRole) {
        const roleName = user.Role?.name || 'Unknown';
        roleStats[roleName] = (roleStats[roleName] || 0) + 1;
      }

      res.json({
        success: true,
        stats: {
          total: totalUsers,
          active: activeUsers,
          inactive: inactiveUsers,
          by_role: roleStats
        }
      });

    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Update notification preferences
  updateNotificationPreferences: async (req, res) => {
    try {
      const userId = req.user.id;
      const { notification_settings } = req.body;

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      await user.update({ notification_settings });

      res.json({
        success: true,
        message: 'Notification preferences updated successfully',
        notification_settings: user.notification_settings
      });

    } catch (error) {
      console.error('Update notification preferences error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Update user preferences
  updateUserPreferences: async (req, res) => {
    try {
      const userId = req.user.id;
      const { preferences } = req.body;

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      await user.update({ preferences });

      res.json({
        success: true,
        message: 'Preferences updated successfully',
        preferences: user.preferences
      });

    } catch (error) {
      console.error('Update user preferences error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Get user activity log
  getUserActivityLog: async (req, res) => {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;

      const { ActivityLog } = require('../models');

      const offset = (page - 1) * limit;

      const { count, rows: activities } = await ActivityLog.findAndCountAll({
        where: { user_id: userId },
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['created_at', 'DESC']]
      });

      res.json({
        success: true,
        count,
        totalPages: Math.ceil(count / limit),
        currentPage: parseInt(page),
        activities: activities.map(activity => ({
          id: activity.id,
          action: activity.action,
          description: activity.description,
          ip_address: activity.ip_address,
          timestamp: activity.created_at,
          metadata: activity.metadata
        }))
      });

    } catch (error) {
      console.error('Get user activity log error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Download user data
  downloadUserData: async (req, res) => {
    try {
      const userId = req.user.id;

      const user = await User.findByPk(userId, {
        include: [
          { model: Role, attributes: ['name'] },
          { model: Department, attributes: ['name'] }
        ],
        attributes: { exclude: ['password'] }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Gather all user data
      const { ServiceRequest, Ticket, ActivityLog } = require('../models');

      const serviceRequests = await ServiceRequest.findAll({
        where: { customer_id: userId }
      });

      const tickets = await Ticket.findAll({
        where: { customer_id: userId }
      });

      const activityLogs = await ActivityLog.findAll({
        where: { user_id: userId }
      });

      const userData = {
        profile: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone,
          company_name: user.company_name,
          address: user.address,
          tax_id: user.tax_id,
          role: user.Role?.name,
          department: user.Department?.name,
          is_active: user.is_active,
          preferences: user.preferences,
          notification_settings: user.notification_settings,
          created_at: user.created_at
        },
        service_requests: serviceRequests,
        tickets: tickets,
        activity_logs: activityLogs
      };

      // Set headers for file download
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="user_data_${userId}_${Date.now()}.json"`);

      res.json(userData);

    } catch (error) {
      console.error('Download user data error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Delete user account (soft delete)
  deleteUserAccount: async (req, res) => {
    try {
      const userId = req.user.id;
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({
          success: false,
          error: 'Password is required to delete account'
        });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Invalid password'
        });
      }

      // Soft delete - deactivate account
      await user.update({
        is_active: false,
        email: `deleted_${Date.now()}_${user.email}` // Prevent email conflicts
      });

      // Log the account deletion
      const { ActivityLog } = require('../models');
      await ActivityLog.create({
        user_id: userId,
        action: 'Account Deleted',
        description: 'User requested account deletion',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      res.json({
        success: true,
        message: 'Account deleted successfully'
      });

    } catch (error) {
      console.error('Delete user account error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },
  // Delete user by ID (Admin only - Hard Delete)
  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Pre-delete cleanup to satisfy Foreign Key constraints
      const { ActivityLog, Notification, ServiceRequest } = require('../models');

      // 1. Delete Activity Logs
      await ActivityLog.destroy({ where: { user_id: id } });

      // 2. Delete Notifications
      await Notification.destroy({ where: { user_id: id } });

      // 3. Unassign Service Requests (Don't delete the requests, just free them up)
      await ServiceRequest.update(
        { assigned_to: null, status: 'Submitted' }, // Reset status if needed, or keep 'In Progress' with no assignee? Better to reset to Submitted/Pending so they get noticed.
        { where: { assigned_to: id } }
      );

      // Hard delete (force: true ensures physical deletion if paranoid is enabled)
      await user.destroy({ force: true });

      // Log the deletion (This creates a NEW log. Since the user is gone, who is the 'user_id' of this log? The ADMIN who deleted them. req.user.id. This is fine.)
      await ActivityLog.create({
        user_id: req.user.id,
        action: 'User Deleted',
        description: `Deleted user: ${user.first_name} ${user.last_name} (${user.email})`,
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      res.json({
        success: true,
        message: 'User deleted permanently'
      });

    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }
};

module.exports = userController;
