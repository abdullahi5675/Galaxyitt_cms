const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const path = require('path');
const { testConnection } = require('./config/database');
const authMiddleware = require('./middleware/auth');

const app = express();

// Test database connection on startup
testConnection();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware.requestLogger);

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import routes
const apiRoutes = require('./routes');

// API Routes
app.use('/api', apiRoutes);

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'Galaxy ITT CMS API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV,
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      customers: '/api/customers',
      serviceRequests: '/api/service-requests',
      tickets: '/api/tickets',
      services: '/api/services',
      departments: '/api/departments',
      dashboard: '/api/dashboard',
      reports: '/api/reports'
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Galaxy ITT CMS',
    database: 'Connected'
  });
});

// Error handling middleware
app.use(authMiddleware.errorHandler);

// 404 handler
app.use('*', (req, res) => {
  console.warn(`⚠️ 404 Route not found: ${req.method} ${req.path}`);
  res.status(404).json({
    success: false,
    error: 'Route not found',
    method: req.method,
    path: req.path
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ?? Galaxy ITT CMS Server Started!
  ?? Port: ${PORT}
  ?? Environment: ${process.env.NODE_ENV}
  ???  Database: Connected
  ?? ${new Date().toLocaleString()}
  
  Available Endpoints:
  ?? Authentication: http://localhost:${PORT}/api/auth
  ?? Users: http://localhost:${PORT}/api/users
  ?? Customers: http://localhost:${PORT}/api/customers
  ?? Service Requests: http://localhost:${PORT}/api/service-requests
  ?? Tickets: http://localhost:${PORT}/api/tickets
  ??? Services: http://localhost:${PORT}/api/services
  ?? Departments: http://localhost:${PORT}/api/departments
  ?? Dashboard: http://localhost:${PORT}/api/dashboard
  ?? Reports: http://localhost:${PORT}/api/reports
  
  ?? Health Check: http://localhost:${PORT}/health
  ?? API Documentation: http://localhost:${PORT}/
  `);
});
