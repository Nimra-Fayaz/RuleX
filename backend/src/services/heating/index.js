/**
 * Heating Service Definition
 * Handles presence detection and heating control via MQTT
 */

module.exports = {
  id: 'heating',
  name: 'Heating Service',
  description: 'Controls heating based on presence detection via MQTT',

  triggers: [
    {
      id: 'presence_detected',
      name: 'Presence detected',
      description: 'Fires when PIR sensor detects motion',
      fields: [],
      ingredients: ['timestamp', 'zone'],
    },
    {
      id: 'no_presence',
      name: 'No presence for duration',
      description: 'Fires when no presence detected for specified duration',
      fields: [
        {
          name: 'duration_minutes',
          type: 'number',
          label: 'Duration (minutes)',
          required: true,
          default: 60,
        },
      ],
      ingredients: ['timestamp', 'duration'],
    },
  ],

  actions: [
    {
      id: 'turn_on',
      name: 'Turn heating on',
      description: 'Sends MQTT command to turn heating on',
      fields: [],
    },
    {
      id: 'turn_off',
      name: 'Turn heating off',
      description: 'Sends MQTT command to turn heating off',
      fields: [],
    },
  ],

  queries: [],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Implement - connect to MQTT, subscribe to topics
  },

  shutdown: async () => {
    // TODO: Implement - disconnect MQTT
  },
};
