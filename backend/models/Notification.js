const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define('Notification', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    type: {
        type: DataTypes.STRING(20), // 'info', 'success', 'warning', 'error'
        defaultValue: 'info'
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    related_resource_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    related_resource_type: {
        type: DataTypes.STRING(50), // 'ticket', 'service_request'
        allowNull: true
    }
}, {
    tableName: 'notifications',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false // We don't really need updated_at for notifications usually, but sequelize might expect it. Let's keep it safe or disable if sure.
    // Actually, let's keep it standard.
});

module.exports = Notification;
