/**
 * Notification Service Definition
 * Handles email notifications and HTTP webhooks
 */

const logger = require('../../utils/logger');
const {
  initializeTransporter,
  sendEmail,
  closeTransporter,
  isConfigured: isEmailConfigured,
} = require('./emailClient');
const { sendWebhook } = require('./webhookClient');

module.exports = {
  id: 'notification',
  name: 'Notification Service',
  description: 'Sends email notifications and HTTP webhooks',

  // Database enum mappings
  serviceType: 'NOTIFICATION',
  protocol: 'HTTP',

  triggers: [],

  actions: [
    {
      id: 'send_email',
      name: 'Send Email',
      description: 'Send an email notification with data from any trigger',
      actionType: 'NOTIFY',
      configSchema: {
        type: 'object',
        properties: {
          to: {
            type: 'string',
            description: 'Recipient email address(es), comma-separated for multiple',
            format: 'email',
          },
          subject: {
            type: 'string',
            description: 'Email subject - use {{variableName}} for trigger data',
            placeholder: 'Alert: {{condition}} in {{location}}',
          },
          body: {
            type: 'string',
            description:
              'Email body - use {{variableName}} for trigger data. Available variables depend on the trigger.',
            placeholder: 'Your custom message with {{any}} {{trigger}} {{variables}}',
          },
          isHtml: {
            type: 'boolean',
            description: 'Send as HTML email',
            default: false,
          },
        },
        required: ['to', 'subject', 'body'],
      },
      // No 'accepts' - works with ANY trigger data
    },
    {
      id: 'http_webhook',
      name: 'HTTP Webhook',
      description: 'Send HTTP request to any external service with trigger data',
      actionType: 'WEBHOOK',
      configSchema: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'Target URL - use {{variableName}} for trigger data',
            format: 'uri',
            placeholder: 'https://api.example.com/notify?temp={{temperature}}',
          },
          method: {
            type: 'string',
            description: 'HTTP method',
            enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
            default: 'POST',
          },
          headers: {
            type: 'object',
            description: 'Request headers (key-value pairs)',
            additionalProperties: { type: 'string' },
          },
          body: {
            type: 'object',
            description: 'Request body - use {{variableName}} for trigger data',
            additionalProperties: true,
            placeholder: '{ "message": "{{condition}} at {{location}}" }',
          },
          timeout: {
            type: 'number',
            description: 'Request timeout in milliseconds',
            default: 10000,
            minimum: 1000,
            maximum: 60000,
          },
        },
        required: ['url'],
      },
      // No 'accepts' - works with ANY trigger data
    },
    {
      id: 'send_telegram',
      name: 'Send Telegram Message',
      description: 'Send a Telegram message via bot (requires TELEGRAM_BOT_TOKEN in .env)',
      actionType: 'NOTIFY',
      configSchema: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description: 'Message text - use {{variableName}} for trigger data. Supports Markdown.',
            placeholder: '*Alert!*\nTemperature: {{temperature}}°C\nLocation: {{location}}',
          },
          chatId: {
            type: 'string',
            description:
              'Telegram Chat ID (optional - uses TELEGRAM_CHAT_ID from .env if not provided)',
          },
        },
        required: ['message'],
      },
      // No 'accepts' - works with ANY trigger data
    },
  ],

  /**
   * Execute an action
   * @param {string} actionId - Action ID
   * @param {Object} config - Action configuration
   * @param {Object} ingredients - Data from trigger
   * @returns {Promise<Object>} Action result
   */
  async executeAction(actionId, config, ingredients) {
    logger.debug({ actionId, config }, 'Executing notification action');

    switch (actionId) {
      case 'send_email':
        return await this.sendEmailAction(config, ingredients);
      case 'http_webhook':
        return await this.sendWebhookAction(config, ingredients);
      case 'send_telegram':
        return await this.sendTelegramAction(config, ingredients);
      default:
        throw new Error(`Unknown action: ${actionId}`);
    }
  },

  /**
   * Send email action
   * @param {Object} config - Action config
   * @param {Object} ingredients - Data from trigger
   * @returns {Promise<Object>}
   */
  async sendEmailAction(config, ingredients) {
    const { to, subject, body, isHtml = false } = config;

    // Prepare data for template substitution
    const data = {
      ...ingredients,
      timestamp: ingredients.timestamp || new Date().toISOString(),
      triggerName: ingredients.triggerName || 'Unknown Trigger',
    };

    const result = await sendEmail({
      to,
      subject,
      body,
      isHtml,
      data,
    });

    return result;
  },

  /**
   * Send webhook action
   * @param {Object} config - Action config
   * @param {Object} ingredients - Data from trigger
   * @returns {Promise<Object>}
   */
  async sendWebhookAction(config, ingredients) {
    const { url, method = 'POST', headers = {}, body, timeout = 10000 } = config;

    // Prepare data for template substitution - pass ALL trigger data
    const data = {
      ...ingredients,
      timestamp: ingredients.timestamp || new Date().toISOString(),
    };

    // If no body provided for POST, send all ingredients as JSON
    const requestBody = body || (method === 'POST' ? ingredients : undefined);

    const result = await sendWebhook({
      url,
      method,
      headers,
      body: requestBody,
      timeout,
      data,
    });

    return result;
  },

  /**
   * Send Telegram message action
   * @param {Object} config - Action config
   * @param {Object} ingredients - Data from trigger
   * @returns {Promise<Object>}
   */
  async sendTelegramAction(config, ingredients) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = config.chatId || process.env.TELEGRAM_CHAT_ID;

    if (!botToken) {
      return {
        success: false,
        error: 'TELEGRAM_BOT_TOKEN not configured in .env',
      };
    }

    if (!chatId) {
      return {
        success: false,
        error: 'Chat ID not provided and TELEGRAM_CHAT_ID not configured in .env',
      };
    }

    // Prepare data for template substitution
    const data = {
      ...ingredients,
      timestamp: ingredients.timestamp || new Date().toISOString(),
    };

    const result = await sendWebhook({
      url: `https://api.telegram.org/bot${botToken}/sendMessage`,
      method: 'POST',
      body: {
        chat_id: chatId,
        text: config.message,
        parse_mode: 'Markdown',
      },
      data,
    });

    return result;
  },

  /**
   * Check if email is configured
   * @returns {boolean}
   */
  isEmailConfigured() {
    return isEmailConfigured();
  },

  /**
   * Check if Telegram is configured
   * @returns {boolean}
   */
  isTelegramConfigured() {
    return !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
  },

  /**
   * Initialize the service
   */
  async initialize() {
    // Initialize email transporter if configured
    initializeTransporter();

    logger.info(
      {
        emailConfigured: isEmailConfigured(),
        telegramConfigured: this.isTelegramConfigured(),
      },
      'Notification service initialized'
    );
  },

  /**
   * Shutdown the service
   */
  async shutdown() {
    closeTransporter();
    logger.info('Notification service shutdown');
  },
};
