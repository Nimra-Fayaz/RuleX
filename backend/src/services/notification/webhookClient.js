/**
 * Webhook Client
 * Handles HTTP webhook calls to external services
 */

const axios = require('axios');
const logger = require('../../utils/logger');

/**
 * Replace template variables in text or object
 * @param {string|Object} template - Template with {{variable}} placeholders
 * @param {Object} data - Data object with values
 * @returns {string|Object} Processed value
 */
function processTemplate(template, data) {
  if (typeof template === 'string') {
    return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
      const value = path.split('.').reduce((obj, key) => obj?.[key], data);
      return value !== undefined ? String(value) : match;
    });
  }

  if (typeof template === 'object' && template !== null) {
    if (Array.isArray(template)) {
      return template.map((item) => processTemplate(item, data));
    }

    const result = {};
    for (const [key, value] of Object.entries(template)) {
      result[key] = processTemplate(value, data);
    }
    return result;
  }

  return template;
}

/**
 * Send HTTP webhook request
 * @param {Object} options - Webhook options
 * @param {string} options.url - Target URL
 * @param {string} [options.method='POST'] - HTTP method
 * @param {Object} [options.headers] - Request headers
 * @param {Object|string} [options.body] - Request body
 * @param {number} [options.timeout=10000] - Request timeout in ms
 * @param {Object} [options.data] - Data for template variables
 * @returns {Promise<{ success: boolean, statusCode?: number, response?: any, error?: string }>}
 */
async function sendWebhook({
  url,
  method = 'POST',
  headers = {},
  body,
  timeout = 10000,
  data = {},
}) {
  try {
    // Process templates in URL, headers, and body
    const processedUrl = processTemplate(url, data);
    const processedHeaders = processTemplate(headers, data);
    let processedBody = body;

    if (body) {
      if (typeof body === 'string') {
        // Try to parse JSON string, process template, then re-stringify
        try {
          const parsed = JSON.parse(body);
          processedBody = JSON.stringify(processTemplate(parsed, data));
        } catch {
          processedBody = processTemplate(body, data);
        }
      } else {
        processedBody = processTemplate(body, data);
      }
    }

    const config = {
      method: method.toUpperCase(),
      url: processedUrl,
      headers: {
        'Content-Type': 'application/json',
        ...processedHeaders,
      },
      timeout,
    };

    // Add body for methods that support it
    if (['POST', 'PUT', 'PATCH'].includes(config.method) && processedBody) {
      config.data =
        typeof processedBody === 'string' ? processedBody : JSON.stringify(processedBody);
    }

    logger.debug(
      {
        url: processedUrl,
        method: config.method,
      },
      'Sending webhook request'
    );

    const response = await axios(config);

    logger.info(
      {
        url: processedUrl,
        method: config.method,
        statusCode: response.status,
      },
      'Webhook sent successfully'
    );

    return {
      success: true,
      statusCode: response.status,
      response: response.data,
    };
  } catch (error) {
    const statusCode = error.response?.status;
    const errorMessage = error.response?.data?.message || error.message;

    logger.error(
      {
        url,
        method,
        statusCode,
        error: errorMessage,
      },
      'Webhook request failed'
    );

    return {
      success: false,
      statusCode,
      error: errorMessage,
    };
  }
}

module.exports = {
  sendWebhook,
  processTemplate,
};
