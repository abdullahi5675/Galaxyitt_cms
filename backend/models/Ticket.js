const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Ticket = sequelize.define('Ticket', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    ticket_number: {
        type: DataTypes.STRING(50),
        unique: true,
        allowNull: false
    },
    customer_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    department_id: {
        type: DataTypes.INTEGER,
        references: {
            model: 'departments',
            key: 'id'
        }
    },
    subject: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING(50),
        defaultValue: 'Open' // Open, In Progress, Resolved, Closed
    },
    priority: {
        type: DataTypes.STRING(20),
        defaultValue: 'Medium' // Low, Medium, High, Critical
    },
    assigned_to: {
        type: DataTypes.INTEGER,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    resolution: {
        type: DataTypes.TEXT
    },
    closed_at: {
        type: DataTypes.DATE
    },
    created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    updated_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'tickets',
    timestamps: true, // managed manually in setup.sql but good to keep standard
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = Ticket;
