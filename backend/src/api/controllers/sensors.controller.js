/**
 * Sensors Controller
 * Handles incoming sensor data from ESP32/IoT devices
 */

const asyncHandler = require('../../utils/asyncHandler');
const logger = require('../../utils/logger');
// const ruleEngine = require('../../core/ruleEngine');
// const sensorDataRepository = require('../../repositories/sensorData.repository');

/**
 * Handle presence detection from ESP32
 * POST /api/sensors/presence
 */
exports.handlePresence = asyncHandler(async (req, res) => {
  const { device_id, zone, detected } = req.body;

  logger.info({ device_id, zone, detected }, 'Presence data received');

  // TODO: Store sensor data
  // await sensorDataRepository.create({
  //   serviceId: 'heating-service-id',
  //   dataType: 'presence',
  //   value: detected ? 1 : 0,
  //   rawPayload: req.body,
  // });

  // TODO: Emit trigger to rule engine
  // if (detected) {
  //   await ruleEngine.handleTrigger('heating', 'presence_detected', {
  //     timestamp: new Date().toISOString(),
  //     zone,
  //     device_id,
  //   });
  // }

  res.status(200).json({
    success: true,
    message: 'Presence data received',
    data: { device_id, zone, detected, timestamp: new Date().toISOString() },
  });
});

/**
 * Handle temperature reading from ESP32
 * POST /api/sensors/temperature
 */
exports.handleTemperature = asyncHandler(async (req, res) => {
  const { device_id, temperature, unit = 'celsius' } = req.body;

  logger.info({ device_id, temperature, unit }, 'Temperature data received');

  // TODO: Store sensor data
  // await sensorDataRepository.create({
  //   serviceId: 'weather-service-id',
  //   dataType: 'temperature',
  //   value: temperature,
  //   unit,
  //   rawPayload: req.body,
  // });

  res.status(200).json({
    success: true,
    message: 'Temperature data received',
    data: { device_id, temperature, unit, timestamp: new Date().toISOString() },
  });
});

/**
 * Handle generic sensor data from ESP32
 * POST /api/sensors/data
 */
exports.handleSensorData = asyncHandler(async (req, res) => {
  const { device_id, sensor_type, value, unit } = req.body;

  logger.info({ device_id, sensor_type, value, unit }, 'Sensor data received');

  // TODO: Store sensor data and trigger appropriate rules

  res.status(200).json({
    success: true,
    message: 'Sensor data received',
    data: { device_id, sensor_type, value, unit, timestamp: new Date().toISOString() },
  });
});
