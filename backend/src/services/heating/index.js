/**
 * Heating Service Definition
 * - Receives presence data from ESP32 via HTTP
 * - Controls heater via MQTT
 */

module.exports = {
  id: 'heating',
  name: 'Heating Service',
  description:
    'Controls heating based on presence detection. Receives data via HTTP, sends commands via MQTT.',

  // Database enum mappings
  serviceType: 'HEATING',
  protocol: 'MQTT', // Primary protocol for outgoing commands
  connectionConfig: {
    // MQTT config for sending commands to heater
    mqtt: {
      brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
      topics: {
        command: 'heating/command', // Publish: on/off commands to heater
      },
    },
    // HTTP endpoint for receiving sensor data from ESP32
    http: {
      endpoint: '/api/sensors/presence',
      method: 'POST',
    },
  },

  triggers: [
    {
      id: 'presence_detected',
      name: 'Presence detected',
      description: 'Fires when ESP32 sends presence detection via HTTP',
      triggerType: 'EVENT',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room identifier (optional filter)',
          },
        },
        required: [],
      },
      ingredients: ['timestamp', 'zone', 'device_id'],
    },
    {
      id: 'no_presence',
      name: 'No presence for duration',
      description: 'Fires when no presence detected for specified duration',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          duration_minutes: {
            type: 'number',
            description: 'Duration in minutes without presence',
            default: 60,
            minimum: 1,
            maximum: 1440,
          },
        },
        required: ['duration_minutes'],
      },
      ingredients: ['timestamp', 'duration', 'last_presence_at'],
    },
  ],

  actions: [
    {
      id: 'turn_on',
      name: 'Turn heating on',
      description: 'Publishes MQTT command to turn heating on',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to heat (optional)',
          },
        },
        required: [],
      },
    },
    {
      id: 'turn_off',
      name: 'Turn heating off',
      description: 'Publishes MQTT command to turn heating off',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Zone/room to stop heating (optional)',
          },
        },
        required: [],
      },
    },
  ],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Connect to MQTT broker for publishing commands
  },

  shutdown: async () => {
    // TODO: Disconnect from MQTT broker
  },
};
