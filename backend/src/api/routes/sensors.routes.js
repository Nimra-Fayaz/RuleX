/**
 * Sensors Routes
 * Endpoints for receiving sensor data from ESP32/IoT devices
 * /api/sensors
 */

const router = require('express').Router();
const sensorsController = require('../controllers/sensors.controller');

// POST /api/sensors/presence - Receive presence detection from ESP32 
router.post('/presence', sensorsController.handlePresence);

// POST /api/sensors/temperature - Receive temperature reading from ESP32
router.post('/temperature', sensorsController.handleTemperature);

// POST /api/sensors/humidity - Receive humidity reading from ESP32
router.post('/humidity', sensorsController.handleHumidity);

// POST /api/sensors/data - Generic sensor data endpoint
router.post('/data', sensorsController.handleSensorData);

// GET /api/sensors/data - Get recent sensor data
router.get('/data', sensorsController.getSensorData);

module.exports = router;
