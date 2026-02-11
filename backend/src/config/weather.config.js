/**
 * Weather Service Configuration
 * Loads and validates weather API settings from environment variables
 */

const logger = require('../utils/logger');

const weatherConfig = {
  // OpenWeatherMap API settings
  apiKey: process.env.OPENWEATHER_API_KEY,
  baseUrl: process.env.OPENWEATHER_BASE_URL || 'https://api.openweathermap.org',
  
  // Default location (can be overridden per request)
  defaultLocation: process.env.WEATHER_DEFAULT_LOCATION || 'Saint-Etienne,FR',
  
  // Units: 'metric' (Celsius), 'imperial' (Fahrenheit), 'standard' (Kelvin)
  units: process.env.WEATHER_UNITS || 'metric',
  
  // Cache settings
  cacheTTL: parseInt(process.env.WEATHER_CACHE_TTL, 10) || 300, // 5 minutes default
  
  // Retry settings
  maxRetries: parseInt(process.env.WEATHER_MAX_RETRIES, 10) || 3,
  retryDelay: parseInt(process.env.WEATHER_RETRY_DELAY, 10) || 1000, // 1 second
  
  // Request timeout
  timeout: parseInt(process.env.WEATHER_TIMEOUT, 10) || 10000, // 10 seconds
};

/**
 * Validate required configuration
 * @returns {boolean} True if valid, false otherwise
 */
function validateConfig() {
  const errors = [];

  if (!weatherConfig.apiKey) {
    errors.push('OPENWEATHER_API_KEY is required');
  }

  if (errors.length > 0) {
    logger.warn({ errors }, 'Weather config validation warnings - some features may not work');
    return false;
  }

  logger.info({
    baseUrl: weatherConfig.baseUrl,
    defaultLocation: weatherConfig.defaultLocation,
    units: weatherConfig.units,
    cacheTTL: weatherConfig.cacheTTL,
  }, 'Weather configuration loaded');
  
  return true;
}

/**
 * Check if weather service is configured
 * @returns {boolean}
 */
function isConfigured() {
  return !!weatherConfig.apiKey;
}

module.exports = {
  weatherConfig,
  validateConfig,
  isConfigured,
};
