const { body, param, query, validationResult } = require('express-validator');

const validationMiddleware = {
  // User validation rules
  userValidation: {
    create: [
      body('email')
        .trim()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
      body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
      body('first_name')
        .notEmpty()
        .trim()
        .withMessage('First name is required'),
      body('last_name')
        .notEmpty()
        .trim()
        .withMessage('Last name is required'),
      body('role_id')
        .isInt({ min: 1 })
        .withMessage('Valid role ID is required'),
      body('phone')
        .optional()
        .trim()
        .matches(/^[\+]?[\d\s\(\)\-]{6,20}$/)
        .withMessage('Please provide a valid phone number'),
      body('company_name')
        .optional()
        .trim(),
      body('department_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required')
    ],

    update: [
      body('first_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('First name cannot be empty'),
      body('last_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Last name cannot be empty'),
      body('phone')
        .optional()
        .trim()
        .matches(/^[\+]?[\d\s\(\)\-]{6,20}$/)
        .withMessage('Please provide a valid phone number'),
      body('company_name')
        .optional()
        .trim(),
      body('address')
        .optional()
        .trim(),
      body('tax_id')
        .optional()
        .trim(),
      body('is_active')
        .optional()
        .isBoolean()
        .withMessage('is_active must be a boolean value'),
      body('department_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required'),
      body('account_officer_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid account officer ID is required')
    ],

    changePassword: [
      body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
      body('newPassword')
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long')
        .not()
        .equals(body('currentPassword'))
        .withMessage('New password must be different from current password'),
      body('confirmPassword')
        .custom((value, { req }) => value === req.body.newPassword)
        .withMessage('Passwords do not match')
    ]
  },

  // Customer validation rules
  customerValidation: {
    create: [
      body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
      body('first_name')
        .notEmpty()
        .trim()
        .withMessage('First name is required'),
      body('last_name')
        .notEmpty()
        .trim()
        .withMessage('Last name is required'),
      body('company_name')
        .notEmpty()
        .trim()
        .withMessage('Company name is required'),
      body('phone')
        .optional()
        .trim()
        .matches(/^[\+]?[\d\s\(\)\-]{6,20}$/)
        .withMessage('Please provide a valid phone number'),
      body('address')
        .optional()
        .trim(),
      body('tax_id')
        .optional()
        .trim()
    ],

    update: [
      body('first_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('First name cannot be empty'),
      body('last_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Last name cannot be empty'),
      body('company_name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Company name cannot be empty'),
      body('phone')
        .optional()
        .matches(/^[\+]?[1-9][\d]{0,15}$/)
        .withMessage('Please provide a valid phone number'),
      body('address')
        .optional()
        .trim(),
      body('tax_id')
        .optional()
        .trim(),
      body('is_active')
        .optional()
        .isBoolean()
        .withMessage('is_active must be a boolean value')
    ]
  },

  // Service request validation rules
  serviceRequestValidation: {
    create: [
      body('customer_id')
        .isInt({ min: 1 })
        .withMessage('Valid customer ID is required'),
      body('service_id')
        .isInt({ min: 1 })
        .withMessage('Valid service ID is required'),
      body('title')
        .notEmpty()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Title is required and must be less than 200 characters'),
      body('description')
        .notEmpty()
        .trim()
        .withMessage('Description is required'),
      body('priority')
        .optional()
        .isIn(['Low', 'Medium', 'High'])
        .withMessage('Priority must be Low, Medium, or High'),
      body('department_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required'),
      body('is_site_survey_needed')
        .optional()
        .isBoolean()
        .withMessage('is_site_survey_needed must be a boolean'),
      body('documents')
        .optional()
        .isArray()
        .withMessage('documents must be an array of file paths')
    ],

    update: [
      body('status')
        .optional()
        .isIn(['Submitted', 'Pending', 'In Progress', 'Completed', 'Cancelled', 'Approved', 'Rejected'])
        .withMessage('Invalid status'),
      body('priority')
        .optional()
        .isIn(['Low', 'Medium', 'High'])
        .withMessage('Priority must be Low, Medium, or High'),
      body('assigned_to')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid user ID is required'),
      body('estimated_completion_date')
        .optional()
        .isISO8601()
        .withMessage('Estimated completion date must be a valid date'),
      body('actual_completion_date')
        .optional()
        .isISO8601()
        .withMessage('Actual completion date must be a valid date')
    ],

    assign: [
      body('assigned_to')
        .isInt({ min: 1 })
        .withMessage('Valid user ID is required for assignment')
    ],

    status: [
      body('status')
        .isIn(['Submitted', 'Pending', 'In Progress', 'Completed', 'Cancelled', 'Approved', 'Rejected'])
        .withMessage('Invalid status'),
      body('comments')
        .optional()
        .trim()
    ]
  },

  // Ticket validation rules
  ticketValidation: {
    create: [
      body('customer_id')
        .isInt({ min: 1 })
        .withMessage('Valid customer ID is required'),
      body('subject')
        .notEmpty()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Subject is required and must be less than 200 characters'),
      body('description')
        .notEmpty()
        .trim()
        .withMessage('Description is required'),
      body('department_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required'),
      body('priority')
        .optional()
        .isIn(['Low', 'Medium', 'High'])
        .withMessage('Priority must be Low, Medium, or High')
    ],

    update: [
      body('status')
        .optional()
        .isIn(['Open', 'In Progress', 'Pending', 'Resolved', 'Closed'])
        .withMessage('Invalid status'),
      body('priority')
        .optional()
        .isIn(['Low', 'Medium', 'High'])
        .withMessage('Priority must be Low, Medium, or High'),
      body('assigned_to')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid user ID is required'),
      body('resolution')
        .optional()
        .trim()
    ],

    message: [
      body('message')
        .notEmpty()
        .trim()
        .withMessage('Message content is required'),
      body('sender')
        .optional()
        .trim()
    ],

    assign: [
      body('assigned_to')
        .isInt({ min: 1 })
        .withMessage('Valid user ID is required for assignment')
    ]
  },

  // Service validation rules
  serviceValidation: {
    create: [
      body('name')
        .notEmpty()
        .trim()
        .withMessage('Service name is required'),
      body('description')
        .notEmpty()
        .trim()
        .withMessage('Description is required'),
      body('department_id')
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required'),
      body('sla_days')
        .optional()
        .isInt({ min: 1 })
        .withMessage('SLA days must be a positive integer'),
      body('base_price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Base price must be a positive number')
    ],

    update: [
      body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Service name cannot be empty'),
      body('description')
        .optional()
        .trim(),
      body('department_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid department ID is required'),
      body('sla_days')
        .optional()
        .isInt({ min: 1 })
        .withMessage('SLA days must be a positive integer'),
      body('base_price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Base price must be a positive number'),
      body('is_active')
        .optional()
        .isBoolean()
        .withMessage('is_active must be a boolean')
    ]
  },

  // Department validation rules
  departmentValidation: {
    create: [
      body('name')
        .notEmpty()
        .trim()
        .withMessage('Department name is required'),
      body('description')
        .optional()
        .trim()
    ],

    update: [
      body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Department name cannot be empty'),
      body('description')
        .optional()
        .trim()
    ]
  },

  // Authentication validation rules
  authValidation: {
    login: [
      body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
      body('password')
        .notEmpty()
        .withMessage('Password is required'),
      body('role')
        .optional()
        .isIn(['Customer', 'Office User', 'Department Head', 'Staff/Engineer', 'Finance/Admin', 'Admin'])
        .withMessage('Invalid role')
    ],

    register: [
      body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
      body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
      body('first_name')
        .notEmpty()
        .trim()
        .withMessage('First name is required'),
      body('last_name')
        .notEmpty()
        .trim()
        .withMessage('Last name is required'),
      body('phone')
        .optional()
        .trim()
        .matches(/^[\+]?[\d\s\(\)\-]{6,20}$/)
        .withMessage('Please provide a valid phone number'),
      body('company_name')
        .notEmpty()
        .trim()
        .withMessage('Company name is required for customers'),
      body('role')
        .optional()
        .isIn(['Customer'])
        .withMessage('Only Customer role can register directly')
    ],

    refreshToken: [
      body('token')
        .notEmpty()
        .withMessage('Token is required')
    ],

    forgotPassword: [
      body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address')
    ],

    resetPassword: [
      body('token')
        .notEmpty()
        .withMessage('Token is required'),
      body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
      body('confirmPassword')
        .custom((value, { req }) => value === req.body.password)
        .withMessage('Passwords do not match')
    ]
  },

  // Query parameter validation
  queryValidation: {
    pagination: [
      query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
      query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
    ],

    dateRange: [
      query('start_date')
        .optional()
        .isISO8601()
        .withMessage('Start date must be in ISO 8601 format'),
      query('end_date')
        .optional()
        .isISO8601()
        .withMessage('End date must be in ISO 8601 format')
    ],

    status: [
      query('status')
        .optional()
        .isIn(['Active', 'Inactive', 'Submitted', 'Pending', 'In Progress', 'Completed', 'Cancelled', 'Open', 'Resolved', 'Closed'])
        .withMessage('Invalid status value')
    ],

    priority: [
      query('priority')
        .optional()
        .isIn(['Low', 'Medium', 'High'])
        .withMessage('Priority must be Low, Medium, or High')
    ]
  },

  // Parameter validation
  paramValidation: {
    id: [
      param('id')
        .isInt({ min: 1 })
        .withMessage('ID must be a positive integer')
    ],

    trackingId: [
      param('trackingId')
        .matches(/^REQ-\d{4}-\d{5}$/)
        .withMessage('Invalid tracking ID format')
    ],

    ticketNumber: [
      param('ticketNumber')
        .matches(/^TKT-\d{4}-\d{5}$/)
        .withMessage('Invalid ticket number format')
    ]
  },

  // File validation
  fileValidation: {
    upload: [
      body('file')
        .custom((value, { req }) => {
          if (!req.file) {
            throw new Error('File is required');
          }
          return true;
        }),
      body('file')
        .custom((value, { req }) => {
          const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
          if (!allowedTypes.includes(req.file.mimetype)) {
            throw new Error('Invalid file type');
          }
          return true;
        }),
      body('file')
        .custom((value, { req }) => {
          const maxSize = 5 * 1024 * 1024; // 5MB
          if (req.file.size > maxSize) {
            throw new Error('File size exceeds 5MB limit');
          }
          return true;
        })
    ]
  },

  // Helper function to validate and handle errors
  validate: (validations) => {
    return async (req, res, next) => {
      await Promise.all(validations.map(validation => validation.run(req)));

      const errors = validationResult(req);
      if (errors.isEmpty()) {
        return next();
      }

      res.status(400).json({
        success: false,
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    };
  }
};

module.exports = validationMiddleware;
