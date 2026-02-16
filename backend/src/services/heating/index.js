/**
 * Sensor Service Definition
 * - Receives sensor data from ESP32 via HTTP (presence, temperature, humidity)
 * - Controls heater via MQTT
 * - Tracks heating state, presence, temperature, and humidity history
 */

const logger = require('../../utils/logger');
const mqttClient = require('../../mqtt/mqttClient');
const { mqttConfig, resolveTopic } = require('../../config/mqtt.config');

// --- Internal State ---

/** @type {Map<string, Object>} Zone -> heating state */
const heatingState = new Map();

/** @type {Map<string, Object>} Zone -> last presence data */
const presenceState = new Map();

/** @type {Map<string, Object>} Zone -> temperature data */
const temperatureState = new Map();

/** @type {Map<string, Object>} Zone -> humidity data */
const humidityState = new Map();

/** @type {boolean} */
let initialized = false;

// --- Helper Functions ---

/**
 * Get or create heating state for a zone
 * @param {string} zone - Zone identifier
 * @returns {Object} Zone heating state
 */
function getZoneState(zone) {
  if (!heatingState.has(zone)) {
    heatingState.set(zone, {
      isOn: false,
      lastCommandAt: null,
      lastCommand: null,
      targetTemperature: null,
    });
  }
  return heatingState.get(zone);
}

/**
 * Update presence state for a zone
 * @param {string} zone - Zone identifier
 * @param {boolean} present - Presence detected
 * @param {string} deviceId - Device that reported presence
 */
function updatePresenceState(zone, present, deviceId) {
  const now = new Date().toISOString();
  
  if (!presenceState.has(zone)) {
    presenceState.set(zone, {
      present: false,
      lastPresenceAt: null,
      lastNoPresenceAt: null,
      deviceId: null,
    });
  }

  const state = presenceState.get(zone);
  state.present = present;
  state.deviceId = deviceId;
  
  if (present) {
    state.lastPresenceAt = now;
  } else {
    state.lastNoPresenceAt = now;
  }

  logger.debug(
    { zone, present, deviceId },
    'Presence state updated'
  );
}

/**
 * Update temperature state for a zone
 * @param {string} zone - Zone identifier
 * @param {number} temperature - Temperature in Celsius
 * @param {string} deviceId - Device that reported temperature
 */
function updateTemperatureState(zone, temperature, deviceId) {
  const now = new Date().toISOString();
  
  if (!temperatureState.has(zone)) {
    temperatureState.set(zone, {
      temperature: null,
      lastReadingAt: null,
      deviceId: null,
      history: [],
    });
  }

  const state = temperatureState.get(zone);
  state.temperature = temperature;
  state.lastReadingAt = now;
  state.deviceId = deviceId;
  
  // Keep last 10 readings for history
  state.history.unshift({ temperature, timestamp: now });
  if (state.history.length > 10) state.history.pop();

  logger.debug(
    { zone, temperature, deviceId },
    'Temperature state updated'
  );
}

/**
 * Update humidity state for a zone
 * @param {string} zone - Zone identifier
 * @param {number} humidity - Humidity percentage
 * @param {string} deviceId - Device that reported humidity
 */
function updateHumidityState(zone, humidity, deviceId) {
  const now = new Date().toISOString();
  
  if (!humidityState.has(zone)) {
    humidityState.set(zone, {
      humidity: null,
      lastReadingAt: null,
      deviceId: null,
      history: [],
    });
  }

  const state = humidityState.get(zone);
  state.humidity = humidity;
  state.lastReadingAt = now;
  state.deviceId = deviceId;
  
  // Keep last 10 readings for history
  state.history.unshift({ humidity, timestamp: now });
  if (state.history.length > 10) state.history.pop();

  logger.debug(
    { zone, humidity, deviceId },
    'Humidity state updated'
  );
}

/**
 * Handle incoming MQTT messages for heating
 * @param {Object} message - Parsed MQTT message
 * @param {string} topic - Message topic
 */
function handleHeatingMessage(message, topic) {
  // Parse zone from topic: rulex/heating/{zone}/status
  const topicParts = topic.split('/');
  if (topicParts.length < 4) return;

  const zone = topicParts[2];
  const messageType = topicParts[3];

  if (messageType === 'status') {
    // Update state from heater status report
    const state = getZoneState(zone);
    if (message.isOn !== undefined) state.isOn = message.isOn;
    if (message.temperature !== undefined) state.currentTemperature = message.temperature;

    logger.debug(
      { zone, status: message },
      'Received heating status update'
    );
  }
}

// --- Service Definition ---

const heatingService = {
  id: 'heating',
  name: 'Sensor Service',
  description: 'Handles sensor data (presence, temperature, humidity) and controls heating. Receives data via HTTP, sends commands via MQTT.',

  // Database enum mappings
  serviceType: 'HEATING',
  protocol: 'MQTT',
  
  connectionConfig: {
    mqtt: {
      brokerUrl: mqttConfig.brokerUrl,
      topics: {
        command: mqttConfig.topics.heating.command,
        status: mqttConfig.topics.heating.status,
      },
    },
    http: {
      endpoint: '/api/sensors/data',
      method: 'POST',
    },
  },

  // --- Triggers ---

  triggers: [
    {
      id: 'presence_detected',
      name: 'Presence Detected',
      description: 'Fires when PIR sensor detects movement in the room',
      triggerType: 'EVENT',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Room / zone name (optional filter)',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
      ingredients: ['timestamp', 'zone', 'device_id', 'present'],
    },
    {
      id: 'no_presence',
      name: 'No Presence for Duration',
      description: 'Fires when no movement is detected for a specified duration',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to monitor',
          },
          duration_minutes: {
            type: 'number',
            description: 'Minutes without presence before triggering',
            default: 30,
            minimum: 1,
            maximum: 1440,
            placeholder: 30,
          },
        },
        required: ['duration_minutes'],
      },
      ingredients: ['timestamp', 'zone', 'duration', 'last_presence_at'],
    },
    {
      id: 'room_temperature',
      name: 'Room Temperature',
      description: 'Fires when room temperature meets a specified condition',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Room / zone name',
            placeholder: 'Living Room',
          },
          operator: {
            type: 'string',
            description: 'Comparison operator',
            enum: ['gt', 'lt', 'eq', 'gte', 'lte'],
            default: 'lt',
          },
          threshold: {
            type: 'number',
            description: 'Temperature threshold in Celsius',
            minimum: -20,
            maximum: 50,
            default: 20,
          },
        },
        required: ['operator', 'threshold'],
      },
      ingredients: ['timestamp', 'zone', 'temperature', 'device_id', 'threshold', 'operator'],
    },
    {
      id: 'room_humidity',
      name: 'Room Humidity',
      description: 'Fires when room humidity meets a specified condition',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Room / zone name',
            placeholder: 'Living Room',
          },
          operator: {
            type: 'string',
            description: 'Comparison operator',
            enum: ['gt', 'lt', 'eq', 'gte', 'lte'],
            default: 'gt',
          },
          threshold: {
            type: 'number',
            description: 'Humidity threshold in percentage',
            minimum: 0,
            maximum: 100,
            default: 60,
          },
        },
        required: ['operator', 'threshold'],
      },
      ingredients: ['timestamp', 'zone', 'humidity', 'device_id', 'threshold', 'operator'],
    },
  ],

  // --- Actions ---

  actions: [
    {
      id: 'turn_on',
      name: 'Turn Heating On',
      description: 'Sends MQTT command to turn the heating on for the specified zone',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to heat',
            default: 'default',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
    },
    {
      id: 'turn_off',
      name: 'Turn Heating Off',
      description: 'Sends MQTT command to turn the heating off for the specified zone',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to stop heating',
            default: 'default',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
    },
  ],

  // --- Action Execution ---

  /**
   * Execute a heating action
   * @param {string} actionId - Action ID
   * @param {Object} config - Action configuration
   * @param {Object} ingredients - Data from triggers
   * @returns {Promise<Object>} Action result
   */
  async executeAction(actionId, config, ingredients) {
    const zone = config.zone || ingredients.zone || 'default';

    logger.debug(
      { actionId, zone, config },
      'Executing heating action'
    );

    try {
      switch (actionId) {
        case 'turn_on':
          return await this.turnOn(zone);

        case 'turn_off':
          return await this.turnOff(zone);

        default:
          throw new Error(`Unknown heating action: ${actionId}`);
      }
    } catch (error) {
      logger.error(
        { actionId, zone, error: error.message },
        'Heating action failed'
      );
      return {
        success: false,
        error: error.message,
      };
    }
  },

  /**
   * Turn heating on for a zone
   * @param {string} zone - Zone identifier
   * @returns {Promise<Object>}
   */
  async turnOn(zone) {
    if (!mqttClient.isConnected) {
      throw new Error('MQTT client not connected');
    }

    const command = {
      action: 'turn_on',
      zone,
      timestamp: new Date().toISOString(),
    };

    const topic = resolveTopic(mqttConfig.topics.heating.command, { zone });
    await mqttClient.publish(topic, command);

    // Update local state
    const state = getZoneState(zone);
    state.isOn = true;
    state.lastCommandAt = command.timestamp;
    state.lastCommand = 'turn_on';

    logger.info({ zone }, 'Heating turned ON');

    return {
      success: true,
      message: `Heating turned on for zone: ${zone}`,
      zone,
      isOn: true,
    };
  },

  /**
   * Turn heating off for a zone
   * @param {string} zone - Zone identifier
   * @returns {Promise<Object>}
   */
  async turnOff(zone) {
    if (!mqttClient.isConnected) {
      throw new Error('MQTT client not connected');
    }

    const command = {
      action: 'turn_off',
      zone,
      timestamp: new Date().toISOString(),
    };

    const topic = resolveTopic(mqttConfig.topics.heating.command, { zone });
    await mqttClient.publish(topic, command);

    // Update local state
    const state = getZoneState(zone);
    state.isOn = false;
    state.lastCommandAt = command.timestamp;
    state.lastCommand = 'turn_off';

    logger.info({ zone }, 'Heating turned OFF');

    return {
      success: true,
      message: `Heating turned off for zone: ${zone}`,
      zone,
      isOn: false,
    };
  },

  // --- Trigger Data ---

  /**
   * Get trigger data (ingredients) when a trigger fires
   * @param {Object} trigger - Trigger definition
   * @param {Object} config - Trigger config
   * @returns {Object} Data available to actions
   */
  getTriggerData(trigger, config) {
    const zone = config.zone || 'default';
    const presState = presenceState.get(zone) || {};
    const tempState = temperatureState.get(zone) || {};
    const humState = humidityState.get(zone) || {};

    switch (trigger.id) {
      case 'presence_detected':
        return {
          timestamp: new Date().toISOString(),
          zone,
          present: presState.present || false,
          device_id: presState.deviceId || null,
        };

      case 'no_presence':
        const lastPresence = presState.lastPresenceAt 
          ? new Date(presState.lastPresenceAt) 
          : null;
        const duration = lastPresence 
          ? Math.floor((Date.now() - lastPresence.getTime()) / 60000) 
          : null;

        return {
          timestamp: new Date().toISOString(),
          zone,
          duration,
          last_presence_at: presState.lastPresenceAt,
        };

      case 'room_temperature':
        return {
          timestamp: new Date().toISOString(),
          zone,
          temperature: tempState.temperature,
          device_id: tempState.deviceId || null,
          threshold: config.threshold,
          operator: config.operator,
        };

      case 'room_humidity':
        return {
          timestamp: new Date().toISOString(),
          zone,
          humidity: humState.humidity,
          device_id: humState.deviceId || null,
          threshold: config.threshold,
          operator: config.operator,
        };

      default:
        return { timestamp: new Date().toISOString(), zone };
    }
  },

  /**
   * Handle presence data from HTTP endpoint
   * Called by sensors controller
   * @param {Object} data - Presence data from sensor
   */
  handlePresenceData(data) {
    const { zone = 'default', present, device_id } = data;
    updatePresenceState(zone, present, device_id);

    logger.info(
      { zone, present, device_id },
      'Presence data received'
    );

    return {
      success: true,
      zone,
      present,
      timestamp: new Date().toISOString(),
    };
  },

  /**
   * Handle temperature data from HTTP endpoint
   * Called by sensors controller
   * @param {Object} data - Temperature data from sensor
   */
  handleTemperatureData(data) {
    const { zone = 'default', temperature, device_id } = data;
    updateTemperatureState(zone, temperature, device_id);

    logger.info(
      { zone, temperature, device_id },
      'Temperature data received'
    );

    return {
      success: true,
      zone,
      temperature,
      timestamp: new Date().toISOString(),
    };
  },

  /**
   * Handle humidity data from HTTP endpoint
   * Called by sensors controller
   * @param {Object} data - Humidity data from sensor
   */
  handleHumidityData(data) {
    const { zone = 'default', humidity, device_id } = data;
    updateHumidityState(zone, humidity, device_id);

    logger.info(
      { zone, humidity, device_id },
      'Humidity data received'
    );

    return {
      success: true,
      zone,
      humidity,
      timestamp: new Date().toISOString(),
    };
  },

  /**
   * Handle all sensor data at once (presence, temperature, humidity)
   * @param {Object} data - Combined sensor data
   */
  handleSensorData(data) {
    const { zone = 'default', device_id } = data;
    const results = {};

    if (data.present !== undefined) {
      updatePresenceState(zone, data.present, device_id);
      results.presence = data.present;
    }

    if (data.temperature !== undefined) {
      updateTemperatureState(zone, data.temperature, device_id);
      results.temperature = data.temperature;
    }

    if (data.humidity !== undefined) {
      updateHumidityState(zone, data.humidity, device_id);
      results.humidity = data.humidity;
    }

    logger.info(
      { zone, device_id, ...results },
      'Sensor data received'
    );

    return {
      success: true,
      zone,
      ...results,
      timestamp: new Date().toISOString(),
    };
  },

  // --- Status Methods ---

  /**
   * Get heating state for a zone
   * @param {string} zone - Zone identifier
   * @returns {Object}
   */
  getZoneState(zone) {
    return getZoneState(zone);
  },

  /**
   * Get all zones state
   * @returns {Object}
   */
  getAllZonesState() {
    const zones = {};
    for (const [zone, state] of heatingState) {
      zones[zone] = { ...state };
    }
    return zones;
  },

  /**
   * Get presence state for a zone
   * @param {string} zone - Zone identifier
   * @returns {Object|null}
   */
  getPresenceState(zone) {
    return presenceState.get(zone) || null;
  },

  /**
   * Get temperature state for a zone
   * @param {string} zone - Zone identifier
   * @returns {Object|null}
   */
  getTemperatureState(zone) {
    return temperatureState.get(zone) || null;
  },

  /**
   * Get humidity state for a zone
   * @param {string} zone - Zone identifier
   * @returns {Object|null}
   */
  getHumidityState(zone) {
    return humidityState.get(zone) || null;
  },

  /**
   * Get all sensor states for a zone
   * @param {string} zone - Zone identifier
   * @returns {Object}
   */
  getSensorState(zone) {
    return {
      presence: presenceState.get(zone) || null,
      temperature: temperatureState.get(zone) || null,
      humidity: humidityState.get(zone) || null,
    };
  },

  /**
   * Get service status
   * @returns {Object}
   */
  getStatus() {
    return {
      initialized,
      mqttConnected: mqttClient.isConnected,
      zonesCount: heatingState.size,
      zones: this.getAllZonesState(),
      presenceZones: Object.fromEntries(presenceState),
      temperatureZones: Object.fromEntries(temperatureState),
      humidityZones: Object.fromEntries(humidityState),
    };
  },

  // --- Lifecycle Methods ---

  /**
   * Initialize the sensor service
   */
  async initialize() {
    if (initialized) {
      logger.warn('Sensor service already initialized');
      return;
    }

    logger.info('Initializing Sensor Service...');

    try {
      // Subscribe to heating status updates if MQTT is connected
      if (mqttClient.isConnected) {
        await mqttClient.subscribe(
          mqttConfig.topics.heating.all,
          handleHeatingMessage
        );
      }

      initialized = true;
      logger.info('Sensor Service initialized successfully');
    } catch (error) {
      logger.error(
        { error: error.message },
        'Failed to initialize Sensor Service'
      );
      // Don't throw - service can work without MQTT initially
      // and retry connection later
    }
  },

  /**
   * Shutdown the sensor service
   */
  async shutdown() {
    logger.info('Shutting down Sensor Service...');

    try {
      // Unsubscribe from topics
      if (mqttClient.isConnected) {
        await mqttClient.unsubscribe(mqttConfig.topics.heating.all);
      }

      // Clear state
      heatingState.clear();
      presenceState.clear();
      temperatureState.clear();
      humidityState.clear();
      initialized = false;

      logger.info('Sensor Service shutdown complete');
    } catch (error) {
      logger.error(
        { error: error.message },
        'Error during Sensor Service shutdown'
      );
    }
  },
};

module.exports = heatingService;
