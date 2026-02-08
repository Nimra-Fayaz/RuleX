/**
 * Weather Service Definition
 * Provides weather data triggers and queries
 */

module.exports = {
  id: 'weather',
  name: 'Weather Service',
  description: 'Fetches weather data from external API',

  triggers: [
    {
      id: 'condition_changed',
      name: 'Weather condition changes',
      description: 'Fires when weather condition changes (rain, sunny, etc.)',
      fields: [
        {
          name: 'location',
          type: 'string',
          label: 'Location',
          required: true,
          placeholder: 'e.g., London, UK',
        },
      ],
      ingredients: ['temperature', 'condition', 'humidity', 'location'],
    },
  ],

  actions: [],

  queries: [
    {
      id: 'get_current',
      name: 'Get current weather',
      description: 'Fetches current weather for a location',
      fields: [
        {
          name: 'location',
          type: 'string',
          label: 'Location',
          required: true,
        },
      ],
      returns: ['temperature', 'condition', 'humidity'],
    },
  ],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Implement - set up API client
  },

  shutdown: async () => {
    // TODO: Implement - cleanup
  },
};
