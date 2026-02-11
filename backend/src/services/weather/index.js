/**
 * Weather Service Definition
 * Provides weather data triggers from OpenWeatherMap API
 */

const { triggers, evaluateTrigger } = require('./triggers');
const weatherClient = require('./weatherClient');
const logger = require('../../utils/logger');
const { validateConfig, isConfigured } = require('../../config/weather.config');

module.exports = {
  // Service metadata
  id: 'weather',
  name: 'Weather Service',
  description: 'Weather data and triggers from OpenWeatherMap API',
  
  // Database enum mappings
  serviceType: 'WEATHER',
  protocol: 'HTTP',
  
  // All available triggers (14 total)
  triggers,
  
  // Weather service has no actions (read-only)
  actions: [],

  /**
   * Fetch current weather data
   * @param {string} [location] - Location to fetch weather for
   * @returns {Promise<Object>} Weather data
   */
  async fetchData(location) {
    return await weatherClient.fetchCurrentWeather(location);
  },

  /**
   * Get coordinates for a location
   * @param {string} location - Location string (e.g., "Paris,FR")
   * @returns {Promise<Object>} Coordinates
   */
  async geocode(location) {
    return await weatherClient.geocode(location);
  },

  /**
   * Evaluate a trigger against current weather data
   * @param {string} triggerId - Trigger ID
   * @param {Object} config - Trigger configuration (operator, value)
   * @param {Object} weatherData - Weather data from fetchData()
   * @returns {boolean} Whether trigger condition is met
   */
  evaluateTrigger(triggerId, config, weatherData) {
    const trigger = triggers.find((t) => t.id === triggerId);
    if (!trigger) {
      logger.error({ triggerId }, 'Unknown trigger ID');
      return false;
    }
    
    const result = evaluateTrigger(trigger, config, weatherData.raw);
    
    logger.debug({
      triggerId,
      config,
      fieldValue: weatherData.raw[trigger.field],
      result,
    }, 'Trigger evaluated');
    
    return result;
  },

  /**
   * Get a specific trigger by ID
   * @param {string} triggerId - Trigger ID
   * @returns {Object|undefined} Trigger definition
   */
  getTrigger(triggerId) {
    return triggers.find((t) => t.id === triggerId);
  },

  /**
   * Check if weather service is properly configured
   * @returns {boolean}
   */
  isConfigured() {
    return isConfigured();
  },

  /**
   * Initialize the service
   */
  async initialize() {
    // Validate configuration
    const isValid = validateConfig();
    
    if (!isValid) {
      logger.warn('Weather service initialized with missing configuration');
      return;
    }
    
    logger.info('Weather service initialized');
    
    // Optionally pre-warm cache with default location
    try {
      await weatherClient.fetchCurrentWeather();
      logger.info('Weather cache pre-warmed');
    } catch (error) {
      logger.warn({ error: error.message }, 'Failed to pre-warm weather cache');
    }
  },

  /**
   * Shutdown the service
   */
  async shutdown() {
    weatherClient.clearCache();
    logger.info('Weather service shutdown');
  },

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return weatherClient.getCacheStats();
  },
};
