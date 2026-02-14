/**
 * Heating Service Definition
 * - Receives presence data from ESP32 via HTTP
 * - Controls heater via MQTT
 * - Tracks heating state and presence history
 */

const logger = require('../../utils/logger');
const mqttClient = require('../../mqtt/mqttClient');
const { mqttConfig, resolveTopic } = require('../../config/mqtt.config');

// --- Internal State ---

/** @type {Map<string, Object>} Zone -> heating state */
const heatingState = new Map();

/** @type {Map<string, Object>} Zone -> last presence data */
const presenceState = new Map();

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
  name: 'Heating Service',
  description: 'Controls heating based on presence detection. Receives data via HTTP, sends commands via MQTT.',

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
  ],

  // --- Actions ---

  actions: [
    {
      id: 'turn_on',
      name: 'Turn Heating On',
      description: 'Sends MQTT command to turn the heating on',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to heat',
            default: 'default',
          },
          targetTemperature: {
            type: 'number',
            description: 'Target temperature in Celsius',
            minimum: 15,
            maximum: 30,
          },
        },
        required: [],
      },
    },
    {
      id: 'turn_off',
      name: 'Turn Heating Off',
      description: 'Sends MQTT command to turn the heating off',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to stop heating',
            default: 'default',
          },
        },
        required: [],
      },
    },
    {
      id: 'set_temperature',
      name: 'Set target temperature',
      description: 'Sets the target temperature for a zone',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to set temperature',
            default: 'default',
          },
          temperature: {
            type: 'number',
            description: 'Target temperature in Celsius',
            minimum: 15,
            maximum: 30,
          },
        },
        required: ['temperature'],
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
          return await this.turnOn(zone, config.targetTemperature);

        case 'turn_off':
          return await this.turnOff(zone);

        case 'set_temperature':
          return await this.setTemperature(zone, config.temperature);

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
   * @param {number} [targetTemperature] - Optional target temperature
   * @returns {Promise<Object>}
   */
  async turnOn(zone, targetTemperature = null) {
    if (!mqttClient.isConnected) {
      throw new Error('MQTT client not connected');
    }

    const command = {
      action: 'turn_on',
      zone,
      timestamp: new Date().toISOString(),
    };

    if (targetTemperature !== null) {
      command.targetTemperature = targetTemperature;
    }

    const topic = resolveTopic(mqttConfig.topics.heating.command, { zone });
    await mqttClient.publish(topic, command);

    // Update local state
    const state = getZoneState(zone);
    state.isOn = true;
    state.lastCommandAt = command.timestamp;
    state.lastCommand = 'turn_on';
    if (targetTemperature) state.targetTemperature = targetTemperature;

    logger.info(
      { zone, targetTemperature },
      'Heating turned ON'
    );

    return {
      success: true,
      message: `Heating turned on for zone: ${zone}`,
      zone,
      isOn: true,
      targetTemperature,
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

  /**
   * Set target temperature for a zone
   * @param {string} zone - Zone identifier
   * @param {number} temperature - Target temperature
   * @returns {Promise<Object>}
   */
  async setTemperature(zone, temperature) {
    if (!mqttClient.isConnected) {
      throw new Error('MQTT client not connected');
    }

    const command = {
      action: 'set_temperature',
      zone,
      targetTemperature: temperature,
      timestamp: new Date().toISOString(),
    };

    const topic = resolveTopic(mqttConfig.topics.heating.command, { zone });
    await mqttClient.publish(topic, command);

    // Update local state
    const state = getZoneState(zone);
    state.targetTemperature = temperature;
    state.lastCommandAt = command.timestamp;
    state.lastCommand = 'set_temperature';

    logger.info(
      { zone, temperature },
      'Target temperature set'
    );

    return {
      success: true,
      message: `Temperature set to ${temperature}C for zone: ${zone}`,
      zone,
      targetTemperature: temperature,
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
    const state = presenceState.get(zone) || {};

    switch (trigger.id) {
      case 'presence_detected':
        return {
          timestamp: new Date().toISOString(),
          zone,
          present: state.present || false,
          device_id: state.deviceId || null,
        };

      case 'no_presence':
        const lastPresence = state.lastPresenceAt 
          ? new Date(state.lastPresenceAt) 
          : null;
        const duration = lastPresence 
          ? Math.floor((Date.now() - lastPresence.getTime()) / 60000) 
          : null;

        return {
          timestamp: new Date().toISOString(),
          zone,
          duration,
          last_presence_at: state.lastPresenceAt,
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
    };
  },

  // --- Lifecycle Methods ---

  /**
   * Initialize the heating service
   */
  async initialize() {
    if (initialized) {
      logger.warn('Heating service already initialized');
      return;
    }

    logger.info('Initializing Heating Service...');

    try {
      // Subscribe to heating status updates if MQTT is connected
      if (mqttClient.isConnected) {
        await mqttClient.subscribe(
          mqttConfig.topics.heating.all,
          handleHeatingMessage
        );
      }

      initialized = true;
      logger.info('Heating Service initialized successfully');
    } catch (error) {
      logger.error(
        { error: error.message },
        'Failed to initialize Heating Service'
      );
      // Don't throw - service can work without MQTT initially
      // and retry connection later
    }
  },

  /**
   * Shutdown the heating service
   */
  async shutdown() {
    logger.info('Shutting down Heating Service...');

    try {
      // Unsubscribe from topics
      if (mqttClient.isConnected) {
        await mqttClient.unsubscribe(mqttConfig.topics.heating.all);
      }

      // Clear state
      heatingState.clear();
      presenceState.clear();
      initialized = false;

      logger.info('Heating Service shutdown complete');
    } catch (error) {
      logger.error(
        { error: error.message },
        'Error during Heating Service shutdown'
      );
    }
  },
};

module.exports = heatingService;
