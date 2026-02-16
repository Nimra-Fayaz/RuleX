/**
 * Sensors Controller
 * Handles incoming sensor data from ESP32/IoT devices
 */

const asyncHandler = require('../../utils/asyncHandler');
const logger = require('../../utils/logger');
const serviceRegistry = require('../../core/serviceRegistry');
const { prisma } = require('../../utils/db');

/**
 * Handle presence detection from ESP32
 * POST /api/sensors/presence
 * 
 * Body: { device_id, zone, detected }
 */
exports.handlePresence = asyncHandler(async (req, res) => {
  const { device_id, zone = 'default', detected } = req.body;

  // Validate required fields
  if (!device_id) {
    return res.status(400).json({
      success: false,
      error: 'device_id is required',
    });
  }

  if (detected === undefined) {
    return res.status(400).json({
      success: false,
      error: 'detected is required (boolean)',
    });
  }

  const present = Boolean(detected);
  const timestamp = new Date().toISOString();

  logger.info(
    { device_id, zone, present },
    'Presence data received from sensor'
  );

  // Get heating service and update presence state
  const heatingService = serviceRegistry.getService('heating');
  if (heatingService && typeof heatingService.handlePresenceData === 'function') {
    heatingService.handlePresenceData({
      zone,
      present,
      device_id,
    });
  }

  // Store sensor data in database
  try {
    // Find or create the sensor service entry
    let sensorService = await prisma.service.findFirst({
      where: { serviceName: 'Sensor Service' },
    });

    if (!sensorService) {
      sensorService = await prisma.service.create({
        data: {
          serviceName: 'Sensor Service',
          serviceType: 'SENSOR',
          protocol: 'HTTP',
          connectionConfig: {},
        },
      });
    }

    // Store the sensor reading
    await prisma.sensorData.create({
      data: {
        serviceId: sensorService.id,
        dataType: 'presence',
        value: present ? 1 : 0,
        unit: 'boolean',
        rawPayload: {
          device_id,
          zone,
          detected,
          timestamp,
        },
      },
    });

    logger.debug({ zone, device_id }, 'Presence data stored in database');
  } catch (error) {
    // Log but don't fail the request if DB storage fails
    logger.error(
      { error: error.message, zone, device_id },
      'Failed to store presence data in database'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Presence data received',
    data: {
      device_id,
      zone,
      present,
      timestamp,
    },
  });
});

/**
 * Handle temperature reading from ESP32
 * POST /api/sensors/temperature
 * 
 * Body: { device_id, temperature, unit }
 */
exports.handleTemperature = asyncHandler(async (req, res) => {
  const { device_id, temperature, unit = 'celsius', zone = 'default' } = req.body;

  // Validate required fields
  if (!device_id) {
    return res.status(400).json({
      success: false,
      error: 'device_id is required',
    });
  }

  if (temperature === undefined || typeof temperature !== 'number') {
    return res.status(400).json({
      success: false,
      error: 'temperature is required (number)',
    });
  }

  const timestamp = new Date().toISOString();

  logger.info(
    { device_id, temperature, unit, zone },
    'Temperature data received from sensor'
  );

  // Update heating service temperature state
  const heatingService = serviceRegistry.getService('heating');
  if (heatingService && typeof heatingService.handleTemperatureData === 'function') {
    heatingService.handleTemperatureData({
      zone,
      temperature,
      device_id,
    });
  }

  // Store sensor data in database
  try {
    let sensorService = await prisma.service.findFirst({
      where: { serviceName: 'Sensor Service' },
    });

    if (!sensorService) {
      sensorService = await prisma.service.create({
        data: {
          serviceName: 'Sensor Service',
          serviceType: 'SENSOR',
          protocol: 'HTTP',
          connectionConfig: {},
        },
      });
    }

    await prisma.sensorData.create({
      data: {
        serviceId: sensorService.id,
        dataType: 'temperature',
        value: temperature,
        unit: unit === 'fahrenheit' ? '°F' : '°C',
        rawPayload: {
          device_id,
          zone,
          temperature,
          unit,
          timestamp,
        },
      },
    });

    logger.debug({ zone, device_id, temperature }, 'Temperature data stored');
  } catch (error) {
    logger.error(
      { error: error.message, zone, device_id },
      'Failed to store temperature data in database'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Temperature data received',
    data: {
      device_id,
      zone,
      temperature,
      unit,
      timestamp,
    },
  });
});

/**
 * Handle humidity reading from ESP32
 * POST /api/sensors/humidity
 * 
 * Body: { device_id, humidity, zone }
 */
exports.handleHumidity = asyncHandler(async (req, res) => {
  const { device_id, humidity, zone = 'default' } = req.body;

  // Validate required fields
  if (!device_id) {
    return res.status(400).json({
      success: false,
      error: 'device_id is required',
    });
  }

  if (humidity === undefined || typeof humidity !== 'number') {
    return res.status(400).json({
      success: false,
      error: 'humidity is required (number)',
    });
  }

  if (humidity < 0 || humidity > 100) {
    return res.status(400).json({
      success: false,
      error: 'humidity must be between 0 and 100',
    });
  }

  const timestamp = new Date().toISOString();

  logger.info(
    { device_id, humidity, zone },
    'Humidity data received from sensor'
  );

  // Update heating service humidity state
  const heatingService = serviceRegistry.getService('heating');
  if (heatingService && typeof heatingService.handleHumidityData === 'function') {
    heatingService.handleHumidityData({
      zone,
      humidity,
      device_id,
    });
  }

  // Store sensor data in database
  try {
    let sensorService = await prisma.service.findFirst({
      where: { serviceName: 'Sensor Service' },
    });

    if (!sensorService) {
      sensorService = await prisma.service.create({
        data: {
          serviceName: 'Sensor Service',
          serviceType: 'SENSOR',
          protocol: 'HTTP',
          connectionConfig: {},
        },
      });
    }

    await prisma.sensorData.create({
      data: {
        serviceId: sensorService.id,
        dataType: 'humidity',
        value: humidity,
        unit: '%',
        rawPayload: {
          device_id,
          zone,
          humidity,
          timestamp,
        },
      },
    });

    logger.debug({ zone, device_id, humidity }, 'Humidity data stored');
  } catch (error) {
    logger.error(
      { error: error.message, zone, device_id },
      'Failed to store humidity data in database'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Humidity data received',
    data: {
      device_id,
      zone,
      humidity,
      timestamp,
    },
  });
});

/**
 * Handle generic sensor data from ESP32
 * POST /api/sensors/data
 * 
 * Body: { device_id, sensor_type, value, unit, zone }
 */
exports.handleSensorData = asyncHandler(async (req, res) => {
  const { 
    device_id, 
    sensor_type, 
    value, 
    unit = '', 
    zone = 'default',
    metadata = {} 
  } = req.body;

  // Validate required fields
  if (!device_id) {
    return res.status(400).json({
      success: false,
      error: 'device_id is required',
    });
  }

  if (!sensor_type) {
    return res.status(400).json({
      success: false,
      error: 'sensor_type is required',
    });
  }

  if (value === undefined) {
    return res.status(400).json({
      success: false,
      error: 'value is required',
    });
  }

  const timestamp = new Date().toISOString();

  logger.info(
    { device_id, sensor_type, value, unit, zone },
    'Generic sensor data received'
  );

  // Store sensor data in database
  try {
    let sensorService = await prisma.service.findFirst({
      where: { serviceName: 'Sensor Service' },
    });

    if (!sensorService) {
      sensorService = await prisma.service.create({
        data: {
          serviceName: 'Sensor Service',
          serviceType: 'SENSOR',
          protocol: 'HTTP',
          connectionConfig: {},
        },
      });
    }

    await prisma.sensorData.create({
      data: {
        serviceId: sensorService.id,
        dataType: sensor_type,
        value: typeof value === 'number' ? value : parseFloat(value) || 0,
        unit,
        rawPayload: {
          device_id,
          zone,
          sensor_type,
          value,
          unit,
          metadata,
          timestamp,
        },
      },
    });

    logger.debug({ zone, device_id, sensor_type }, 'Sensor data stored');
  } catch (error) {
    logger.error(
      { error: error.message, zone, device_id, sensor_type },
      'Failed to store sensor data in database'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Sensor data received',
    data: {
      device_id,
      zone,
      sensor_type,
      value,
      unit,
      timestamp,
    },
  });
});

/**
 * Get recent sensor data
 * GET /api/sensors/data
 * 
 * Query: { sensor_type, device_id, zone, limit }
 */
exports.getSensorData = asyncHandler(async (req, res) => {
  const { 
    sensor_type, 
    device_id, 
    zone,
    limit = 100 
  } = req.query;

  const where = {};
  
  if (sensor_type) {
    where.dataType = sensor_type;
  }

  // Filter by rawPayload fields if provided
  if (device_id || zone) {
    where.rawPayload = {
      path: [],
      ...(device_id && { device_id }),
      ...(zone && { zone }),
    };
  }

  const data = await prisma.sensorData.findMany({
    where,
    orderBy: { timestamp: 'desc' },
    take: Math.min(parseInt(limit, 10) || 100, 1000),
    select: {
      id: true,
      dataType: true,
      value: true,
      unit: true,
      timestamp: true,
      rawPayload: true,
    },
  });

  res.json({
    success: true,
    count: data.length,
    data,
  });
});
