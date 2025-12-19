-- Galaxy ITT CMS Database Schema
-- PostgreSQL
-- This file matches the sequelize models and seeding logic in resetSystem.js
-- Drop existing tables if they exist (Order matters for foreign keys)
DROP TABLE IF EXISTS feedback,
notifications,
usage_data,
service_activation,
payments,
invoices,
approval_requests,
workflow_logs,
tickets,
service_requests,
activity_logs,
services,
users,
departments,
roles,
sla_config CASCADE;
-- 1. Departments Table
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 2. Roles Table
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    permissions JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 3. Users Table (Customers, Staff, Admin)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    company_name VARCHAR(200),
    address TEXT,
    tax_id VARCHAR(50),
    role_id INTEGER REFERENCES roles(id),
    department_id INTEGER REFERENCES departments(id),
    account_officer_id INTEGER REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    must_change_password BOOLEAN DEFAULT false,
    preferences JSONB DEFAULT '{"theme": "light", "language": "en", "timezone": "UTC"}'::jsonb,
    notification_settings JSONB DEFAULT '{"email": true, "inApp": true, "push": false, "sms": false}'::jsonb,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 4. Services Table
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    department_id INTEGER REFERENCES departments(id),
    sla_days INTEGER DEFAULT 7,
    base_price DECIMAL(10, 2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 5. Service Requests Table
CREATE TABLE service_requests (
    id SERIAL PRIMARY KEY,
    tracking_id VARCHAR(50) UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES users(id) NOT NULL,
    service_id INTEGER REFERENCES services(id) NOT NULL,
    department_id INTEGER REFERENCES departments(id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'Medium',
    status VARCHAR(50) DEFAULT 'Submitted',
    assigned_to INTEGER REFERENCES users(id),
    is_site_survey_needed BOOLEAN DEFAULT false,
    documents TEXT DEFAULT '[]',
    -- Storing as JSON string
    estimated_completion_date DATE,
    actual_completion_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 6. Tickets Table (Referenced by Feedback, kept for schema integrity)
CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES users(id) NOT NULL,
    department_id INTEGER REFERENCES departments(id),
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'Open',
    priority VARCHAR(20) DEFAULT 'Medium',
    assigned_to INTEGER REFERENCES users(id),
    resolution TEXT,
    closed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 7. Workflow Logs Table
CREATE TABLE workflow_logs (
    id SERIAL PRIMARY KEY,
    request_id INTEGER REFERENCES service_requests(id),
    ticket_id INTEGER REFERENCES tickets(id),
    changed_by INTEGER REFERENCES users(id),
    previous_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 8. Activity Logs Table
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(200) NOT NULL,
    description TEXT,
    ip_address VARCHAR(50),
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 9. Invoices Table
CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    request_id INTEGER REFERENCES service_requests(id),
    customer_id INTEGER REFERENCES users(id),
    amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'Pending',
    due_date DATE,
    paid_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 10. Payments Table
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES invoices(id),
    amount DECIMAL(10, 2) NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR(50) NOT NULL,
    reference_number VARCHAR(100),
    status VARCHAR(20) DEFAULT 'Pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 11. Notifications Table
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    type VARCHAR(20) DEFAULT 'info',
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    related_resource_id INTEGER,
    related_resource_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- 12. Feedback Table
CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    request_id INTEGER REFERENCES service_requests(id),
    ticket_id INTEGER REFERENCES tickets(id),
    customer_id INTEGER REFERENCES users(id),
    rating INTEGER CHECK (
        rating >= 1
        AND rating <= 5
    ),
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Create indexes for better performance
CREATE INDEX idx_service_requests_tracking_id ON service_requests(tracking_id);
CREATE INDEX idx_service_requests_customer_id ON service_requests(customer_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_tickets_ticket_number ON tickets(ticket_number);
CREATE INDEX idx_tickets_customer_id ON tickets(customer_id);
CREATE INDEX idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_users_last_login ON users(last_login);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at DESC);
-- =============================================
-- SEED DATA
-- =============================================
-- 1. Insert Roles (Explicit IDs to prevent ambiguity)
INSERT INTO roles (id, name, permissions)
VALUES (1, 'Admin', '{"manage_all": true}'),
    (2, 'Department Head', '{"manage_dept": true}'),
    (3, 'Staff/Engineer', '{"manage_requests": true}'),
    (4, 'Customer', '{"create_requests": true}'),
    (5, 'Office User', '{"manage_office": true}'),
    (6, 'Finance/Admin', '{"manage_finance": true}');
-- Adjust the sequence to start after ID 6
ALTER SEQUENCE roles_id_seq RESTART WITH 7;
-- 2. Insert Departments (Explicit IDs)
INSERT INTO departments (id, name, description)
VALUES (
        1,
        'Network & Data Center',
        'Handles network infrastructure, data center management, and connectivity services'
    ),
    (
        2,
        'Software Department',
        'Software development, application support, and digital solutions'
    );
-- Adjust the sequence to start after ID 2
ALTER SEQUENCE departments_id_seq RESTART WITH 3;
-- 3. Insert Services
-- Software Services (Dept ID 2)
INSERT INTO services (name, department_id, base_price, sla_days)
VALUES ('IT Consulting', 2, 5000.00, 7),
    ('Software Development', 2, 15000.00, 30),
    (
        'Digital Transformation Services',
        2,
        20000.00,
        45
    );
-- Network Services (Dept ID 1)
INSERT INTO services (name, department_id, base_price, sla_days)
VALUES ('Cloud Solutions', 1, 8000.00, 14),
    ('Cybersecurity', 1, 10000.00, 10),
    ('Network Installations', 1, 12000.00, 21);
-- 4. Initial System Admin User
-- Password: 'Admin123!' (Hashed)
INSERT INTO users (
        first_name,
        last_name,
        email,
        password,
        phone,
        role_id,
        is_active
    )
VALUES (
        'System',
        'Admin',
        'admin@galaxyitt.com',
        '$2a$10$w8.ScQoFj/xQx.vj.q.x.O7x.vj.q.x.O7x.vj.q.x.O7',
        '1234567890',
        1,
        true
    );
-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = CURRENT_TIMESTAMP;
RETURN NEW;
END;
$$ language 'plpgsql';
CREATE TRIGGER update_users_updated_at BEFORE
UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_service_requests_updated_at BEFORE
UPDATE ON service_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE
UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();