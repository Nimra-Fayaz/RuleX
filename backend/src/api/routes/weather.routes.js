/**
 * Weather Routes
 * Routes for weather service endpoints
 */

const router = require('express').Router();
const weatherController = require('../controllers/weather.controller');

/**
 * @route GET /api/weather/current
 * @description Get current weather data
 * @query {string} location - Location to fetch weather for (optional, uses default if not provided)
 */
router.get('/current', weatherController.getCurrentWeather);

/**
 * @route GET /api/weather/triggers
 * @description Get all available weather triggers
 */
router.get('/triggers', weatherController.getTriggers);

/**
 * @route GET /api/weather/triggers/:triggerId
 * @description Get a specific trigger by ID
 * @param {string} triggerId - Trigger ID
 */
router.get('/triggers/:triggerId', weatherController.getTriggerById);

/**
 * @route POST /api/weather/evaluate
 * @description Evaluate a trigger condition against current weather
 * @body {string} triggerId - Trigger ID
 * @body {object} config - Trigger configuration (operator, value)
 * @body {string} location - Location (optional)
 */
router.post('/evaluate', weatherController.evaluateTrigger);

/**
 * @route GET /api/weather/geocode
 * @description Geocode a location to coordinates
 * @query {string} location - Location to geocode (required)
 */
router.get('/geocode', weatherController.geocode);

/**
 * @route GET /api/weather/cache/stats
 * @description Get weather cache statistics
 */
router.get('/cache/stats', weatherController.getCacheStats);

/**
 * @route GET /api/weather/polling/status
 * @description Get weather condition poller status
 */
router.get('/polling/status', weatherController.getPollingStatus);

/**
 * @route POST /api/weather/polling/trigger
 * @description Manually trigger a weather condition poll
 */
router.post('/polling/trigger', weatherController.triggerPoll);

module.exports = router;
