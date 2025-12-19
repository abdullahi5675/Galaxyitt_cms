const jwt = require('jsonwebtoken');

const authMiddleware = {
  // Verify JWT token
  verifyToken: (req, res, next) => {
    try {
      const token = req.header('Authorization')?.replace('Bearer ', '');

      if (!token) {
        console.warn('⚠️ No token provided in request to:', req.path);
        return res.status(401).json({ 
          success: false,
          error: 'Access denied. No token provided.' 
        });
      }

      console.log('🔐 Verifying token for:', req.path);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('✅ Token verified for user:', decoded.email);
      req.user = decoded;
      next();

    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        console.error('❌ Invalid token error:', error.message);
        return res.status(401).json({ 
          success: false,
          error: 'Invalid token.' 
        });
      }
      if (error.name === 'TokenExpiredError') {
        console.warn('⚠️ Token expired');
        return res.status(401).json({ 
          success: false,
          error: 'Token expired.' 
        });
      }
      console.error('Token verification error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Server error' 
      });
    }
  },

  // Check if user has required role
  requireRole: (...roles) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          success: false,
          error: 'Authentication required' 
        });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ 
          success: false,
          error: 'Insufficient permissions' 
        });
      }

      next();
    };
  },

  // Check if user has permission
  requirePermission: (permission) => {
    return async (req, res, next) => {
      try {
        if (!req.user) {
          return res.status(401).json({ 
            success: false,
            error: 'Authentication required' 
          });
        }

        // In real app, check permissions from database
        // For now, allow based on role
        const adminRoles = ['Admin', 'Department Head'];
        if (adminRoles.includes(req.user.role)) {
          return next();
        }

        // Check specific permissions
        const userPermissions = {
          'Customer': ['view_own_requests', 'create_requests'],
          'Office User': ['view_all_requests', 'assign_requests'],
          'Staff/Engineer': ['view_assigned_requests', 'update_progress'],
          'Finance/Admin': ['view_financials', 'manage_invoices']
        };

        const rolePermissions = userPermissions[req.user.role] || [];
        if (rolePermissions.includes(permission)) {
          return next();
        }

        return res.status(403).json({ 
          success: false,
          error: 'Insufficient permissions' 
        });

      } catch (error) {
        console.error('Permission check error:', error);
        res.status(500).json({ 
          success: false,
          error: 'Server error' 
        });
      }
    };
  },

  // Check if user is owner of resource
  checkOwnership: (model, paramName = 'id', ownerField = 'customer_id') => {
    return async (req, res, next) => {
      try {
        const resourceId = req.params[paramName];
        const userId = req.user.id;

        // Admin and staff can access all resources
        if (['Admin', 'Department Head', 'Staff/Engineer', 'Office User'].includes(req.user.role)) {
          return next();
        }

        const resource = await model.findByPk(resourceId);
        if (!resource) {
          return res.status(404).json({ 
            success: false,
            error: 'Resource not found' 
          });
        }

        // Check if user is the owner
        if (resource[ownerField] !== userId) {
          return res.status(403).json({ 
            success: false,
            error: 'Access denied. You do not own this resource.' 
          });
        }

        req.resource = resource;
        next();

      } catch (error) {
        console.error('Ownership check error:', error);
        res.status(500).json({ 
          success: false,
          error: 'Server error' 
        });
      }
    };
  },

  // Validate request body
  validateRequest: (validationRules) => {
    return async (req, res, next) => {
      try {
        await Promise.all(validationRules.map(rule => rule.run(req)));
        
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({ 
            success: false,
            errors: errors.array() 
          });
        }

        next();
      } catch (error) {
        console.error('Validation error:', error);
        res.status(500).json({ 
          success: false,
          error: 'Validation error' 
        });
      }
    };
  },

  // Rate limiting middleware (simple version)
  rateLimit: (windowMs = 15 * 60 * 1000, maxRequests = 100) => {
    const requests = new Map();

    return (req, res, next) => {
      const ip = req.ip;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Clean up old entries
      for (const [key, timestamps] of requests) {
        const validTimestamps = timestamps.filter(time => time > windowStart);
        if (validTimestamps.length === 0) {
          requests.delete(key);
        } else {
          requests.set(key, validTimestamps);
        }
      }

      // Check current IP
      const ipRequests = requests.get(ip) || [];
      if (ipRequests.length >= maxRequests) {
        return res.status(429).json({ 
          success: false,
          error: 'Too many requests. Please try again later.' 
        });
      }

      // Add current request
      ipRequests.push(now);
      requests.set(ip, ipRequests);

      // Set headers
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', maxRequests - ipRequests.length);
      res.setHeader('X-RateLimit-Reset', new Date(now + windowMs).toISOString());

      next();
    };
  },

  // Logging middleware
  requestLogger: (req, res, next) => {
    const start = Date.now();
    const originalSend = res.send;

    res.send = function (body) {
      const duration = Date.now() - start;
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
      originalSend.call(this, body);
    };

    next();
  },

  // Error handling middleware
  errorHandler: (err, req, res, next) => {
    console.error('Error:', err.stack);

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
      success: false,
      error: message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  }
};

module.exports = authMiddleware;
