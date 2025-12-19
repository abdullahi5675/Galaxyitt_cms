const { Notification } = require('../models');

/**
 * Create an in-app notification for a user
 * @param {number} userId - User ID to send notification to
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} type - Notification type (info, success, warning, error)
 * @returns {Promise<Object>} Created notification
 */
const createNotification = async (userId, title, message, type = 'info') => {
    try {
        const notification = await Notification.create({
            user_id: userId,
            title,
            message,
            type,
            is_read: false
        });

        console.log(`📬 In-app notification created for user ${userId}: ${title}`);
        return { success: true, notification };
    } catch (error) {
        console.error('Error creating notification:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Create notifications for multiple users
 * @param {Array<number>} userIds - Array of user IDs
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 * @returns {Promise<Object>} Result
 */
const createBulkNotifications = async (userIds, title, message, type = 'info') => {
    try {
        const notifications = await Promise.all(
            userIds.map(userId => createNotification(userId, title, message, type))
        );

        const successCount = notifications.filter(n => n.success).length;
        console.log(`📬 Created ${successCount}/${userIds.length} bulk notifications`);

        return { success: true, count: successCount };
    } catch (error) {
        console.error('Error creating bulk notifications:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Notification templates for common events
 */
const notificationTemplates = {
    accountCreated: (name, role) => ({
        title: 'Welcome to GalaxyITT!',
        message: `Your ${role} account has been created successfully. Please check your email for login details.`,
        type: 'success'
    }),

    passwordChangeRequired: () => ({
        title: 'Password Change Required',
        message: 'For security reasons, you must change your password before continuing.',
        type: 'warning'
    }),

    requestSubmitted: (trackingId) => ({
        title: 'Request Submitted',
        message: `Your service request ${trackingId} has been submitted and is pending review.`,
        type: 'info'
    }),

    requestAssigned: (trackingId, staffName) => ({
        title: 'Request Assigned',
        message: `Service request ${trackingId} has been assigned to ${staffName}.`,
        type: 'info'
    }),

    requestCompleted: (trackingId) => ({
        title: 'Request Completed',
        message: `Your service request ${trackingId} has been completed successfully.`,
        type: 'success'
    }),

    ticketCreated: (ticketNumber) => ({
        title: 'Ticket Created',
        message: `Your support ticket ${ticketNumber} has been created and assigned to our team.`,
        type: 'info'
    }),

    ticketAssigned: (ticketNumber, staffName) => ({
        title: 'Ticket Assigned',
        message: `Support ticket ${ticketNumber} has been assigned to ${staffName}.`,
        type: 'info'
    }),

    ticketResolved: (ticketNumber) => ({
        title: 'Ticket Resolved',
        message: `Your support ticket ${ticketNumber} has been resolved.`,
        type: 'success'
    }),

    taskAssigned: (taskType, taskId) => ({
        title: 'New Task Assigned',
        message: `You have been assigned a new ${taskType}: ${taskId}. Please review and take action.`,
        type: 'warning'
    }),

    accountActivated: () => ({
        title: 'Account Activated',
        message: 'Your account has been activated successfully.',
        type: 'success'
    }),

    accountDeactivated: () => ({
        title: 'Account Deactivated',
        message: 'Your account has been deactivated. Please contact your administrator.',
        type: 'error'
    })
};

module.exports = {
    createNotification,
    createBulkNotifications,
    notificationTemplates
};
