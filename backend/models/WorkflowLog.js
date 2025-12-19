const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WorkflowLog = sequelize.define('WorkflowLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    request_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'service_requests',
            key: 'id'
        }
    },
    changed_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    previous_status: {
        type: DataTypes.STRING(50)
    },
    new_status: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    comments: {
        type: DataTypes.TEXT
    }
}, {
    tableName: 'workflow_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false // We only care when the log was created
});

module.exports = WorkflowLog;
