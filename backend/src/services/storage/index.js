/**
 * Storage Service Definition
 * Handles data storage to CSV files
 */

module.exports = {
  id: 'storage',
  name: 'Storage Service',
  description: 'Writes data to CSV files',

  triggers: [],

  actions: [
    {
      id: 'write_csv',
      name: 'Write to CSV',
      description: 'Appends data to a CSV file',
      fields: [
        {
          name: 'filename',
          type: 'string',
          label: 'Filename',
          required: true,
          default: 'data.csv',
        },
        {
          name: 'columns',
          type: 'array',
          label: 'Columns to write',
          required: false,
          description: 'Leave empty to write all ingredients',
        },
      ],
    },
  ],

  queries: [],

  // Service lifecycle methods
  initialize: async () => {
    // TODO: Implement - ensure data directory exists
  },

  shutdown: async () => {
    // TODO: Implement - cleanup
  },
};
