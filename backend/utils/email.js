const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  // Send email
  async sendEmail(to, subject, html, attachments = []) {
    try {
      const mailOptions = {
        from: `"Galaxy ITT CMS" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to,
        subject,
        html,
        attachments
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send service request confirmation
  async sendRequestConfirmation(customerEmail, customerName, trackingId, serviceType) {
    const subject = 'Service Request Confirmation - Galaxy ITT';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Service Request Confirmation</h2>
        <p>Dear ${customerName},</p>
        <p>Thank you for submitting your service request with Galaxy ITT.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">Request Details:</h3>
          <p><strong>Tracking ID:</strong> ${trackingId}</p>
          <p><strong>Service Type:</strong> ${serviceType}</p>
          <p><strong>Date Submitted:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>You can track the progress of your request using your tracking ID.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(customerEmail, subject, html);
  }

  // Send status update notification
  async sendStatusUpdate(customerEmail, customerName, trackingId, newStatus, serviceType) {
    const subject = `Service Request Status Update - ${trackingId}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Service Request Status Update</h2>
        <p>Dear ${customerName},</p>
        <p>The status of your service request has been updated.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">Updated Details:</h3>
          <p><strong>Tracking ID:</strong> ${trackingId}</p>
          <p><strong>Service Type:</strong> ${serviceType}</p>
          <p><strong>New Status:</strong> <span style="color: #1976d2; font-weight: bold;">${newStatus}</span></p>
          <p><strong>Updated On:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>You can continue to track the progress of your request using your tracking ID.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(customerEmail, subject, html);
  }

  // Send completion notification
  async sendCompletionNotification(customerEmail, customerName, trackingId, serviceType) {
    const subject = `Service Request Completed - ${trackingId}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4caf50;">Service Request Completed</h2>
        <p>Dear ${customerName},</p>
        <p>We are pleased to inform you that your service request has been completed.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">Completion Details:</h3>
          <p><strong>Tracking ID:</strong> ${trackingId}</p>
          <p><strong>Service Type:</strong> ${serviceType}</p>
          <p><strong>Completion Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>We value your feedback! Please take a moment to rate our service.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(customerEmail, subject, html);
  }

  // Send ticket notification
  async sendTicketNotification(customerEmail, customerName, ticketNumber, subject, message) {
    const emailSubject = `Support Ticket Created - ${ticketNumber}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Support Ticket Created</h2>
        <p>Dear ${customerName},</p>
        <p>A new support ticket has been created for your request.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">Ticket Details:</h3>
          <p><strong>Ticket Number:</strong> ${ticketNumber}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong> ${message}</p>
          <p><strong>Created On:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
        
        <p>Our support team will review your ticket and respond shortly.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(customerEmail, emailSubject, html);
  }

  // Send password reset email
  async sendPasswordReset(email, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
    const subject = 'Password Reset Request - Galaxy ITT CMS';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Password Reset</h2>
        <p>You have requested to reset your password for Galaxy ITT CMS.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <p>Click the link below to reset your password:</p>
          <p style="text-align: center;">
            <a href="${resetUrl}" style="background-color: #1976d2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </p>
          <p style="color: #666; font-size: 12px; margin-top: 10px;">
            This link will expire in 1 hour.
          </p>
        </div>
        
        <p>If you did not request a password reset, please ignore this email.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(email, subject, html);
  }

  // Send welcome email
  async sendWelcomeEmail(email, name) {
    const subject = 'Welcome to Galaxy ITT CMS';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1976d2;">Welcome to Galaxy ITT Customer Management System</h2>
        <p>Dear ${name},</p>
        <p>Thank you for registering with Galaxy ITT CMS. Your account has been successfully created.</p>
        
        <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333;">What you can do:</h3>
          <ul>
            <li>Submit service requests</li>
            <li>Track request progress</li>
            <li>Manage support tickets</li>
            <li>View service history</li>
            <li>Provide feedback</li>
          </ul>
        </div>
        
        <p>You can now log in to your account and start using our services.</p>
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    return this.sendEmail(email, subject, html);
  }
}

module.exports = new EmailService();
