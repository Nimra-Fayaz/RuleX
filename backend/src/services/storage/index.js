/**
 * Storage Service Definition
 * Handles data storage to CSV files
 */

module.exports = {
  id: 'storage',
  name: 'Storage Service',
  description: 'Writes data to CSV files',

  // Database enum mappings
  serviceType: 'STORAGE',
  protocol: 'INTERNAL',
  connectionConfig: {
    dataDirectory: process.env.DATA_DIR || './data',
  },

  triggers: [],

  actions: [
    {
      id: 'write_csv',
      name: 'Write to CSV',
      description: 'Appends data to a CSV file with timestamp',
      actionType: 'WRITE',
      configSchema: {
        type: 'object',
        properties: {
          filename: {
            type: 'string',
            description: 'Name of the CSV file',
            default: 'data.csv',
          },
          columns: {
            type: 'array',
            description: 'Columns to write (leave empty for all ingredients)',
            items: { type: 'string' },
          },
        },
        required: ['filename'],
      },
      accepts: ['temperature', 'humidity', 'timestamp', 'location'],
    },
  ],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Implement - ensure data directory exists
  },

  shutdown: async () => {
    // TODO: Implement - cleanup
  },
};
