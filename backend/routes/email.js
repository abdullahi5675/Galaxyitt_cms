const express = require('express');
const router = express.Router();
const emailService = require('../utils/emailService');

/**
 * POST /api/email/send-staff-credentials
 * Send staff member login credentials email
 */
router.post('/send-staff-credentials', async (req, res) => {
  try {
    const { staffEmail, staffName, tempPassword, department, createdBy } = req.body;

    if (!staffEmail || !staffName || !tempPassword || !department) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendStaffCredentialsEmail(
      staffEmail,
      staffName,
      tempPassword,
      department,
      createdBy
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Staff credentials email sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in send-staff-credentials route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/send-admin-credentials
 * Send department admin login credentials email
 */
router.post('/send-admin-credentials', async (req, res) => {
  try {
    const { adminEmail, adminName, tempPassword, department } = req.body;

    if (!adminEmail || !adminName || !tempPassword || !department) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendAdminCredentialsEmail(
      adminEmail,
      adminName,
      tempPassword,
      department
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Admin credentials email sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in send-admin-credentials route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/send-customer-registration
 * Send customer registration confirmation email
 */
router.post('/send-customer-registration', async (req, res) => {
  try {
    const { customerEmail, customerName, verificationLink } = req.body;

    if (!customerEmail || !customerName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendCustomerRegistrationEmail(
      customerEmail,
      customerName,
      verificationLink || 'https://galaxyitt.com/verify-email'
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Registration email sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in send-customer-registration route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/service-request-created
 * Send service request creation notifications
 */
router.post('/service-request-created', async (req, res) => {
  try {
    const { customerEmail, customerName, requestId, requestDetails, adminEmail, adminName } = req.body;

    if (!customerEmail || !customerName || !requestId || !adminEmail) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendServiceRequestCreatedEmail(
      customerEmail,
      customerName,
      requestId,
      requestDetails,
      adminEmail,
      adminName
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Service request emails sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send emails',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in service-request-created route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/request-assigned-to-staff
 * Send service request assignment notification to staff
 */
router.post('/request-assigned-to-staff', async (req, res) => {
  try {
    const { staffEmail, staffName, requestId, requestDetails, customerName } = req.body;

    if (!staffEmail || !staffName || !requestId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendRequestAssignedToStaffEmail(
      staffEmail,
      staffName,
      requestId,
      requestDetails,
      customerName
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Assignment email sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in request-assigned-to-staff route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/request-completed
 * Send service request completion notifications
 */
router.post('/request-completed', async (req, res) => {
  try {
    const { customerEmail, customerName, requestId, adminEmail, adminName } = req.body;

    if (!customerEmail || !customerName || !requestId || !adminEmail) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendRequestCompletedEmail(
      customerEmail,
      customerName,
      requestId,
      adminEmail,
      adminName
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Completion emails sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send emails',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in request-completed route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/support-ticket-created
 * Send support ticket creation notifications
 */
router.post('/support-ticket-created', async (req, res) => {
  try {
    const { customerEmail, customerName, ticketId, ticketDetails, adminEmail, adminName } = req.body;

    if (!customerEmail || !customerName || !ticketId || !adminEmail) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendSupportTicketCreatedEmail(
      customerEmail,
      customerName,
      ticketId,
      ticketDetails,
      adminEmail,
      adminName
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Support ticket emails sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send emails',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in support-ticket-created route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/ticket-assigned-to-staff
 * Send support ticket assignment notification to staff
 */
router.post('/ticket-assigned-to-staff', async (req, res) => {
  try {
    const { staffEmail, staffName, ticketId, ticketDetails } = req.body;

    if (!staffEmail || !staffName || !ticketId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendTicketAssignedToStaffEmail(
      staffEmail,
      staffName,
      ticketId,
      ticketDetails
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Ticket assignment email sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send email',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in ticket-assigned-to-staff route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * POST /api/email/ticket-resolved
 * Send support ticket resolution notifications
 */
router.post('/ticket-resolved', async (req, res) => {
  try {
    const { customerEmail, customerName, ticketId, adminEmail, adminName } = req.body;

    if (!customerEmail || !customerName || !ticketId || !adminEmail) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    const result = await emailService.sendTicketResolvedEmail(
      customerEmail,
      customerName,
      ticketId,
      adminEmail,
      adminName
    );

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Resolution emails sent successfully',
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send emails',
        error: result.error,
      });
    }
  } catch (error) {
    console.error('Error in ticket-resolved route:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
});

/**
 * GET /api/email/health
 * Check email service health
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Email service is operational',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
