/**
 * Services Configuration
 * Centralized configuration for all service-related settings
 */

const logger = require('../utils/logger');

const servicesConfig = {
  // Storage Service - CSV output
  storage: {
    csvOutputPath: process.env.CSV_OUTPUT_PATH || './data/temperature.csv',
    dataDirectory: process.env.DATA_DIR || './data',
  },

  // Weather Service
  weather: {
    apiKey: process.env.OPENWEATHER_API_KEY,
    baseUrl: process.env.OPENWEATHER_BASE_URL || 'https://api.openweathermap.org',
    location: process.env.WEATHER_DEFAULT_LOCATION || 'Saint-Etienne,FR',
    units: process.env.WEATHER_UNITS || 'metric',
    cacheTTL: parseInt(process.env.WEATHER_CACHE_TTL, 10) || 300,
    maxRetries: parseInt(process.env.WEATHER_MAX_RETRIES, 10) || 3,
    retryDelay: parseInt(process.env.WEATHER_RETRY_DELAY, 10) || 1000,
    timeout: parseInt(process.env.WEATHER_TIMEOUT, 10) || 10000,
    // Condition-based polling configuration
    polling: {
      enabled: process.env.WEATHER_POLLING_ENABLED !== 'false', // Enabled by default
      intervalMinutes: parseInt(process.env.WEATHER_POLLING_INTERVAL_MINUTES, 10) || 15,
      // Minimum interval to prevent API rate limiting (OpenWeather free tier: 1000 calls/day)
      minIntervalMinutes: parseInt(process.env.WEATHER_POLLING_MIN_INTERVAL, 10) || 5,
      // Maximum interval
      maxIntervalMinutes: parseInt(process.env.WEATHER_POLLING_MAX_INTERVAL, 10) || 60,
    },
  },

  // Heating Service - MQTT
  heating: {
    mqttBrokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
    mqttUsername: process.env.MQTT_USERNAME || '',
    mqttPassword: process.env.MQTT_PASSWORD || '',
    commandTopic: process.env.HEATING_COMMAND_TOPIC || 'heating/command',
  },

  // Notification Service - Email & Webhooks
  notification: {
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
    },
    webhook: {
      defaultTimeout: parseInt(process.env.WEBHOOK_DEFAULT_TIMEOUT, 10) || 10000,
    },
  },
};

/**
 * Required environment variables
 */
const REQUIRED_CONFIG = [
  { key: 'OPENWEATHER_API_KEY', path: 'weather.apiKey', service: 'Weather' },
];

/**
 * Validate all required configuration
 * @param {boolean} failFast - If true, throws error on missing required config
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
function validateServicesConfig(failFast = true) {
  const errors = [];
  const warnings = [];

  // Check required config
  for (const { key, path, service } of REQUIRED_CONFIG) {
    const value = path.split('.').reduce((obj, k) => obj?.[k], servicesConfig);
    if (!value) {
      errors.push(`${key} is required for ${service} Service`);
    }
  }

  // Log results
  if (errors.length > 0) {
    logger.error({ errors }, 'Services configuration validation failed');
    if (failFast) {
      throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
    }
  }

  if (warnings.length > 0) {
    logger.warn({ warnings }, 'Services configuration warnings');
  }

  logger.info(
    {
      storage: { csvOutputPath: servicesConfig.storage.csvOutputPath },
      weather: {
        location: servicesConfig.weather.location,
        configured: !!servicesConfig.weather.apiKey,
        polling: {
          enabled: servicesConfig.weather.polling.enabled,
          intervalMinutes: servicesConfig.weather.polling.intervalMinutes,
        },
      },
      heating: { mqttBrokerUrl: servicesConfig.heating.mqttBrokerUrl },
    },
    'Services configuration loaded'
  );

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Get config for a specific service
 * @param {string} serviceName - Service name (storage, weather, heating)
 * @returns {Object} Service configuration
 */
function getServiceConfig(serviceName) {
  return servicesConfig[serviceName] || {};
}

/**
 * Check if a service is configured
 * @param {string} serviceName - Service name
 * @returns {boolean}
 */
function isServiceConfigured(serviceName) {
  const config = servicesConfig[serviceName];
  if (!config) return false;

  switch (serviceName) {
    case 'weather':
      return !!config.apiKey;
    case 'heating':
      return !!config.mqttBrokerUrl;
    case 'storage':
      return !!config.csvOutputPath;
    case 'notification':
      return !!(config.smtp?.host || true); // Webhook works without SMTP
    default:
      return true;
  }
}

module.exports = {
  servicesConfig,
  validateServicesConfig,
  getServiceConfig,
  isServiceConfigured,
};
