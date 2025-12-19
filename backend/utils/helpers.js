const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const helperUtils = {
  // Generate random string
  generateRandomString: (length = 10) => {
    return crypto.randomBytes(length).toString('hex').slice(0, length);
  },

  // Generate tracking ID
  generateTrackingId: (prefix = 'REQ') => {
    const year = new Date().getFullYear();
    const random = Math.floor(10000 + Math.random() * 90000);
    return `${prefix}-${year}-${random}`;
  },

  // Generate ticket number
  generateTicketNumber: () => {
    const year = new Date().getFullYear();
    const random = Math.floor(10000 + Math.random() * 90000);
    return `TKT-${year}-${random}`;
  },

  // Generate invoice number
  generateInvoiceNumber: () => {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `INV-${year}${month}-${random}`;
  },

  // Hash password
  hashPassword: async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  },

  // Compare password
  comparePassword: async (password, hashedPassword) => {
    return await bcrypt.compare(password, hashedPassword);
  },

  // Generate JWT token
  generateToken: (payload, expiresIn = '7d') => {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
  },

  // Verify JWT token
  verifyToken: (token) => {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return null;
    }
  },

  // Format date
  formatDate: (date, format = 'YYYY-MM-DD') => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');

    switch (format) {
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`;
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`;
      case 'MM/DD/YYYY':
        return `${month}/${day}/${year}`;
      default:
        return d.toISOString();
    }
  },

  // Format currency
  formatCurrency: (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  },

  // Calculate SLA due date
  calculateSLADueDate: (startDate, slaDays) => {
    const dueDate = new Date(startDate);
    dueDate.setDate(dueDate.getDate() + slaDays);
    return dueDate;
  },

  // Check if date is within SLA
  isWithinSLA: (startDate, completionDate, slaDays) => {
    const start = new Date(startDate);
    const completion = new Date(completionDate);
    const differenceInDays = Math.ceil((completion - start) / (1000 * 60 * 60 * 24));
    return differenceInDays <= slaDays;
  },

  // Calculate age of request/ticket
  calculateAge: (createdDate) => {
    const created = new Date(createdDate);
    const now = new Date();
    const differenceInHours = Math.ceil((now - created) / (1000 * 60 * 60));
    
    if (differenceInHours < 24) {
      return `${differenceInHours} hours`;
    } else {
      const days = Math.floor(differenceInHours / 24);
      return `${days} days`;
    }
  },

  // Sanitize input
  sanitizeInput: (input) => {
    if (typeof input === 'string') {
      return input.trim().replace(/[<>]/g, '');
    }
    return input;
  },

  // Validate email
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Validate phone number
  isValidPhone: (phone) => {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone);
  },

  // Generate password
  generatePassword: (length = 12) => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      password += charset[randomIndex];
    }
    return password;
  },

  // Calculate percentage
  calculatePercentage: (part, total) => {
    if (total === 0) return 0;
    return Math.round((part / total) * 100);
  },

  // Deep clone object
  deepClone: (obj) => {
    return JSON.parse(JSON.stringify(obj));
  },

  // Merge objects
  mergeObjects: (target, source) => {
    return { ...target, ...source };
  },

  // Delay function
  delay: (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // Parse query parameters
  parseQueryParams: (query) => {
    const parsed = {};
    
    if (query.page) parsed.page = parseInt(query.page);
    if (query.limit) parsed.limit = parseInt(query.limit);
    if (query.sort) parsed.sort = query.sort;
    if (query.order) parsed.order = query.order;
    if (query.search) parsed.search = query.search;
    if (query.status) parsed.status = query.status;
    if (query.priority) parsed.priority = query.priority;
    if (query.department) parsed.department = query.department;
    if (query.start_date) parsed.start_date = new Date(query.start_date);
    if (query.end_date) parsed.end_date = new Date(query.end_date);

    return parsed;
  }
};

module.exports = helperUtils;
