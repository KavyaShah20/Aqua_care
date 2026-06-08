const nodemailer = require('nodemailer');
const env = require('../config/env');

/**
 * Create a reusable transporter.
 * Uses SMTP settings from environment variables.
 */
const createTransporter = () => {
  if (!env.SMTP_USER || !env.SMTP_PASS) {
    console.warn('⚠️ SMTP credentials missing. Emails will fail. Please check your .env file.');
  }

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
};

/**
 * Send a password reset email
 */
const sendPasswordResetEmail = async (email, resetToken) => {
  const transporter = createTransporter();
  const resetUrl = `${env.CLIENT_URL}/reset-password/${resetToken}`;

  const mailOptions = {
    from: env.EMAIL_FROM,
    to: email,
    subject: 'AquaCare — Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0ea5e9;">AquaCare Password Reset</h2>
        <p>You have requested a password reset. Click the button below to reset your password:</p>
        <a href="${resetUrl}" 
           style="display: inline-block; background: #0ea5e9; color: white; padding: 12px 24px; 
                  border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #64748b; font-size: 14px;">
          This link will expire in 10 minutes. If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

/**
 * Send a schedule change notification email
 * @param {string} email - Recipient email
 * @param {Object} details - { action, oldDate, newDate, adminResponse, serviceName }
 */
const sendScheduleChangeEmail = async (email, details) => {
  const transporter = createTransporter();
  const { action, oldDate, newDate, adminResponse, serviceName } = details;

  const isApproved = action === 'approved';
  const statusColor = isApproved ? '#10b981' : '#ef4444';
  const statusText = isApproved ? 'Approved' : 'Rejected';

  const mailOptions = {
    from: env.EMAIL_FROM,
    to: email,
    subject: `AquaCare — Schedule Change ${statusText} for ${serviceName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0ea5e9;">AquaCare</h2>
        <h3 style="color: ${statusColor};">Schedule Change ${statusText}</h3>
        <p>The schedule change request for <strong>${serviceName}</strong> has been <strong style="color: ${statusColor};">${action}</strong>.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Original Date</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${oldDate ? new Date(oldDate).toLocaleDateString() : 'N/A'}</td>
          </tr>
          ${isApproved ? `
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">New Date</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0; color: #10b981; font-weight: bold;">${new Date(newDate).toLocaleDateString()}</td>
          </tr>` : ''}
          ${adminResponse ? `
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: bold;">Admin Note</td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${adminResponse}</td>
          </tr>` : ''}
        </table>
        <p style="color: #64748b; font-size: 14px;">
          If you have questions, please contact your admin.
        </p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

module.exports = {
  sendPasswordResetEmail,
  sendScheduleChangeEmail,
};
