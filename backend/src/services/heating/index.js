/**
 * Heating Service Definition
 * Handles presence detection and heating control via MQTT
 */

module.exports = {
  id: 'heating',
  name: 'Heating Service',
  description: 'Controls heating based on presence detection via MQTT',

  // Database enum mappings
  serviceType: 'HEATING',
  protocol: 'MQTT',
  connectionConfig: {
    brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
    topics: {
      presence: 'presence/detected',
      command: 'heating/command',
    },
  },

  triggers: [
    {
      id: 'presence_detected',
      name: 'Presence detected',
      description: 'Fires when PIR sensor detects motion',
      triggerType: 'EVENT',
      parameterSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
      ingredients: ['timestamp', 'zone'],
    },
    {
      id: 'no_presence',
      name: 'No presence for duration',
      description: 'Fires when no presence detected for specified duration',
      triggerType: 'CONDITION',
      parameterSchema: {
        type: 'object',
        properties: {
          duration_minutes: {
            type: 'number',
            description: 'Duration in minutes',
            default: 60,
            required: true,
          },
        },
        required: ['duration_minutes'],
      },
      ingredients: ['timestamp', 'duration'],
    },
  ],

  actions: [
    {
      id: 'turn_on',
      name: 'Turn heating on',
      description: 'Sends MQTT command to turn heating on',
      actionType: 'COMMAND',
      parameterSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
    {
      id: 'turn_off',
      name: 'Turn heating off',
      description: 'Sends MQTT command to turn heating off',
      actionType: 'COMMAND',
      parameterSchema: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  ],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Implement - connect to MQTT, subscribe to topics
  },

  shutdown: async () => {
    // TODO: Implement - disconnect MQTT
  },
};
