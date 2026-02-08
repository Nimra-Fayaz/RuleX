/**
 * Weather Service Definition
 * Provides weather data triggers and queries
 */

module.exports = {
  id: 'weather',
  name: 'Weather Service',
  description: 'Fetches weather data from external API',

  // Database enum mappings
  serviceType: 'WEATHER',
  protocol: 'HTTP',
  connectionConfig: {
    baseUrl: process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5',
    apiKey: process.env.WEATHER_API_KEY,
  },

  triggers: [
    {
      id: 'condition_changed',
      name: 'Weather condition changes',
      description: 'Fires when weather condition changes (rain, sunny, etc.)',
      triggerType: 'EVENT',
      parameterSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'Location to monitor',
            required: true,
          },
        },
        required: ['location'],
      },
      ingredients: ['temperature', 'condition', 'humidity', 'location'],
    },
  ],

  actions: [
    {
      id: 'get_current',
      name: 'Get current weather',
      description: 'Fetches current weather for a location',
      actionType: 'QUERY',
      parameterSchema: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: 'Location to fetch weather for',
            required: true,
          },
        },
        required: ['location'],
      },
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
