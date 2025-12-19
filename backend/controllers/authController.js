const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Role, Department, ActivityLog } = require('../models');
const { validationResult } = require('express-validator');
const emailService = require('../utils/emailService');

const authController = {
  // User login
  login: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // Find user
      const user = await User.findOne({
        where: { email },
        include: [{ model: Role }]
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        });
      }

      // Check if user is active
      if (!user.is_active) {
        return res.status(401).json({
          success: false,
          error: 'Account is deactivated'
        });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        });
      }

      console.log('✅ User authenticated:', user.email);

      // Create JWT token
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.Role.name,
          name: `${user.first_name} ${user.last_name}`,
          department_id: user.department_id
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );

      console.log('🔐 JWT Token created for:', user.email);

      // Log login activity
      await ActivityLog.create({
        user_id: user.id,
        action: 'Login',
        description: 'User logged in successfully',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      // Update last login (in real app)
      // await user.update({ last_login: new Date() });

      // Check if password change is required
      // Note: We still login, but frontend will redirect to change password

      res.json({
        success: true,
        token,
        requirePasswordChange: user.must_change_password, // Send flag to frontend
        user: {
          id: user.id,
          email: user.email,
          name: `${user.first_name} ${user.last_name}`,
          role: user.Role.name,
          department_id: user.department_id,
          company_name: user.company_name
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error during login'
      });
    }
  },

  // User registration
  register: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, first_name, last_name, phone, company_name, role } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'User already exists with this email'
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
        role_id: customerRole.id,
        is_active: true
      });

      // Log registration activity
      await ActivityLog.create({
        user_id: user.id,
        action: 'Registration',
        description: 'User registered successfully',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      // Create JWT token
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: 'Customer',
          name: `${user.first_name} ${user.last_name}`,
          department_id: user.department_id
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );

      // Send registration confirmation email
      const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
      const fullName = `${user.first_name} ${user.last_name}`;

      let emailSent = false;
      try {
        const emailResult = await emailService.sendCustomerRegistrationEmail(email, fullName, verificationLink);
        if (emailResult.success) {
          console.log(`✅ Registration email sent successfully to ${email}`);
          emailSent = true;
        } else {
          console.warn(`⚠️ Email service returned error: ${emailResult.error}`);
        }
      } catch (emailError) {
        console.error('❌ Error sending registration email:', emailError.message);
        // Don't fail the registration if email fails
      }

      res.status(201).json({
        success: true,
        token,
        emailSent: emailSent,
        message: emailSent
          ? 'Registration successful! Please check your email for a confirmation link.'
          : 'Registration successful, but confirmation email could not be sent. Please contact support.',
        user: {
          id: user.id,
          email: user.email,
          name: `${user.first_name} ${user.last_name}`,
          role: 'Customer',
          company_name: user.company_name
        }
      });

    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error during registration'
      });
    }
  },

  // Get current user profile
  getProfile: async (req, res) => {
    try {
      const user = await User.findByPk(req.user.id, {
        attributes: { exclude: ['password'] },
        include: [
          { model: Role },
          { model: Department }
        ]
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
          role: user.Role.name,
          department_id: user.department_id,
          department_name: user.Department ? user.Department.name : null,
          is_active: user.is_active,
          created_at: user.created_at
        }
      });

    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Update profile
  updateProfile: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { first_name, last_name, phone, company_name, address, tax_id } = req.body;
      const userId = req.user.id;

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Update user
      await user.update({
        first_name,
        last_name,
        phone,
        company_name,
        address,
        tax_id
      });

      // Log profile update activity
      await ActivityLog.create({
        user_id: user.id,
        action: 'Profile Update',
        description: 'User updated profile details',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone,
          company_name: user.company_name,
          address: user.address,
          tax_id: user.tax_id
        }
      });

    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Change password
  changePassword: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect'
        });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      // Update password
      await user.update({
        password: hashedPassword,
        must_change_password: false
      });

      // Log password change activity
      await ActivityLog.create({
        user_id: user.id,
        action: 'Password Change',
        description: 'User changed password',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Refresh token
  refreshToken: async (req, res) => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({
          success: false,
          error: 'Token is required'
        });
      }

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Check if user still exists
      const user = await User.findByPk(decoded.id, {
        include: [{ model: Role }]
      });

      if (!user || !user.is_active) {
        return res.status(401).json({
          success: false,
          error: 'User not found or deactivated'
        });
      }

      // Create new token
      const newToken = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.Role.name,
          name: `${user.first_name} ${user.last_name}`,
          department_id: user.department_id
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );

      res.json({
        success: true,
        token: newToken,
        user: {
          id: user.id,
          email: user.email,
          name: `${user.first_name} ${user.last_name}`,
          role: user.Role.name,
          department_id: user.department_id
        }
      });

    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid token'
        });
      }
      console.error('Refresh token error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Forgot Password
  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required'
        });
      }

      const user = await User.findOne({ where: { email } });

      // Always return success even if email not found to prevent enumeration
      if (!user || !user.is_active) {
        return res.json({
          success: true,
          message: 'If an account exists with this email, you will receive a password reset link.'
        });
      }

      // Create reset token (valid for 1 hour)
      const resetToken = jwt.sign(
        { id: user.id, purpose: 'password_reset' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Create reset link
      const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

      // Send email
      await emailService.sendPasswordResetEmail(user.email, resetLink);

      res.json({
        success: true,
        message: 'If an account exists with this email, you will receive a password reset link.'
      });

    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  },

  // Reset Password
  resetPassword: async (req, res) => {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({
          success: false,
          error: 'Token and new password are required'
        });
      }

      // Verify token
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (e) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or expired token'
        });
      }

      if (decoded.purpose !== 'password_reset') {
        return res.status(400).json({
          success: false,
          error: 'Invalid token type'
        });
      }

      const user = await User.findByPk(decoded.id);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      // Update password
      await user.update({
        password: hashedPassword,
        must_change_password: false // Reset flag if set
      });

      // Revoke any existing sessions/tokens if you had a blacklist mechanism
      // For now, simple JWT doesn't support revocation without state, 
      // but changing password effectively secures the account for future logins.

      res.json({
        success: true,
        message: 'Password has been reset successfully. You can now login.'
      });

    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }
};

module.exports = authController;
