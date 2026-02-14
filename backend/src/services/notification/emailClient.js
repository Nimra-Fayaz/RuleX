/**
 * Email Client
 * Handles sending emails using Nodemailer
 */

const nodemailer = require('nodemailer');
const logger = require('../../utils/logger');
const { getServiceConfig } = require('../../config/services.config');

let transporter = null;

/**
 * Initialize email transporter
 * @returns {Object} Nodemailer transporter
 */
function initializeTransporter() {
  const config = getServiceConfig('notification');

  if (!config.smtp?.host) {
    logger.warn('Email SMTP not configured - email sending disabled');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user
      ? {
          user: config.smtp.user,
          pass: config.smtp.pass,
        }
      : undefined,
  });

  logger.info(
    {
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
    },
    'Email transporter initialized'
  );

  return transporter;
}

/**
 * Verify transporter connection
 * @returns {Promise<boolean>}
 */
async function verifyConnection() {
  if (!transporter) {
    return false;
  }

  try {
    await transporter.verify();
    logger.info('Email transporter connection verified');
    return true;
  } catch (error) {
    logger.error({ error: error.message }, 'Email transporter verification failed');
    return false;
  }
}

/**
 * Replace template variables in text
 * @param {string} template - Template string with {{variable}} placeholders
 * @param {Object} data - Data object with values
 * @returns {string} Processed string
 */
function processTemplate(template, data) {
  if (!template) return '';

  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
    const value = path.split('.').reduce((obj, key) => obj?.[key], data);
    return value !== undefined ? String(value) : match;
  });
}

/**
 * Send an email
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email(s)
 * @param {string} options.subject - Email subject
 * @param {string} options.body - Email body (plain text or HTML)
 * @param {boolean} [options.isHtml=false] - Whether body is HTML
 * @param {Object} [options.data] - Data for template variables
 * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
 */
async function sendEmail({ to, subject, body, isHtml = false, data = {} }) {
  const config = getServiceConfig('notification');

  if (!transporter) {
    return {
      success: false,
      error: 'Email transporter not initialized. Check SMTP configuration.',
    };
  }

  try {
    // Process templates
    const processedSubject = processTemplate(subject, data);
    const processedBody = processTemplate(body, data);

    const mailOptions = {
      from: config.smtp.from || config.smtp.user,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject: processedSubject,
      [isHtml ? 'html' : 'text']: processedBody,
    };

    const info = await transporter.sendMail(mailOptions);

    logger.info(
      {
        messageId: info.messageId,
        to: mailOptions.to,
        subject: processedSubject,
      },
      'Email sent successfully'
    );

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    logger.error(
      {
        to,
        subject,
        error: error.message,
      },
      'Failed to send email'
    );

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Close transporter connection
 */
function closeTransporter() {
  if (transporter) {
    transporter.close();
    transporter = null;
    logger.info('Email transporter closed');
  }
}

/**
 * Check if email is configured
 * @returns {boolean}
 */
function isConfigured() {
  const config = getServiceConfig('notification');
  return !!(config.smtp?.host && config.smtp?.port);
}

module.exports = {
  initializeTransporter,
  verifyConnection,
  sendEmail,
  closeTransporter,
  isConfigured,
  processTemplate,
};
