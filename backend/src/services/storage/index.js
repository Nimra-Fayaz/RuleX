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
      description: 'Appends data to a CSV file',
      actionType: 'WRITE',
      parameterSchema: {
        type: 'object',
        properties: {
          filename: {
            type: 'string',
            description: 'Name of the CSV file',
            default: 'data.csv',
            required: true,
          },
          columns: {
            type: 'array',
            description: 'Columns to write (leave empty for all ingredients)',
            items: { type: 'string' },
            required: false,
          },
        },
        required: ['filename'],
      },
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
