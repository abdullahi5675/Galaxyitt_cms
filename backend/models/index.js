const User = require('./User');
const Department = require('./Department');
const Role = require('./Role');
const Service = require('./Service');
const ServiceRequest = require('./ServiceRequest');
const Ticket = require('./Ticket');
console.log('DEBUG: Imported Ticket model:', Ticket);
const Invoice = require('./Invoice');
const Feedback = require('./Feedback');
const Notification = require('./Notification');
const WorkflowLog = require('./WorkflowLog');
const Payment = require('./Payment');
const ActivityLog = require('./ActivityLog');

// Define associations
User.belongsTo(Role, { foreignKey: 'role_id' });
User.belongsTo(Department, { foreignKey: 'department_id' });
User.belongsTo(User, { as: 'AccountOfficer', foreignKey: 'account_officer_id' });
User.hasMany(Notification, { foreignKey: 'user_id' });
Notification.belongsTo(User, { foreignKey: 'user_id' });

Service.belongsTo(Department, { foreignKey: 'department_id' });
Department.hasMany(Service, { foreignKey: 'department_id' });
Department.hasMany(ServiceRequest, { foreignKey: 'department_id' });
Department.hasMany(User, { foreignKey: 'department_id' });

ServiceRequest.belongsTo(User, { as: 'Customer', foreignKey: 'customer_id' });
ServiceRequest.belongsTo(Service, { foreignKey: 'service_id' });
ServiceRequest.belongsTo(Department, { foreignKey: 'department_id' });
ServiceRequest.belongsTo(User, { as: 'AssignedTo', foreignKey: 'assigned_to' });
ServiceRequest.hasMany(WorkflowLog, { foreignKey: 'request_id' });

WorkflowLog.belongsTo(ServiceRequest, { foreignKey: 'request_id' });
WorkflowLog.belongsTo(User, { as: 'ChangedBy', foreignKey: 'changed_by' });

Invoice.belongsTo(ServiceRequest, { foreignKey: 'request_id' });
Invoice.belongsTo(User, { foreignKey: 'customer_id' });
Invoice.hasMany(Payment, { foreignKey: 'invoice_id' });

Payment.belongsTo(Invoice, { foreignKey: 'invoice_id' });

Feedback.belongsTo(ServiceRequest, { foreignKey: 'request_id' });
Feedback.belongsTo(User, { foreignKey: 'customer_id' });

ActivityLog.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(ActivityLog, { foreignKey: 'user_id' });

Ticket.belongsTo(User, { as: 'Customer', foreignKey: 'customer_id' });
Ticket.belongsTo(Department, { foreignKey: 'department_id' });
Ticket.belongsTo(User, { as: 'AssignedTo', foreignKey: 'assigned_to' });
User.hasMany(Ticket, { foreignKey: 'customer_id' });
Department.hasMany(Ticket, { foreignKey: 'department_id' });

module.exports = {
  User,
  Department,
  Role,
  Service,
  ServiceRequest,
  Invoice,
  Feedback,
  Notification,
  WorkflowLog,
  Payment,
  ActivityLog
};
