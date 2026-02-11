/**
 * Storage Service Definition
 * Handles data storage to CSV files
 */

const logger = require('../../utils/logger');
const { writeToCSV, readCSV, ensureDirectoryExists } = require('./csvWriter');
const { getServiceConfig } = require('../../config/services.config');

module.exports = {
  id: 'storage',
  name: 'Storage Service',
  description: 'Writes data to CSV files',

  // Database enum mappings
  serviceType: 'STORAGE',
  protocol: 'INTERNAL',

  triggers: [],

  actions: [
    {
      id: 'write_csv',
      name: 'Write to CSV',
      description: 'Appends trigger data to a CSV file with timestamp',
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
            description:
              'Columns to write - use trigger field names (e.g., temperature, windSpeed, condition). Leave empty to auto-detect from trigger.',
            items: { type: 'string' },
            placeholder: '["timestamp", "temperature", "location"]',
          },
        },
        required: ['filename'],
      },
      // No 'accepts' - works with ANY trigger data
    },
  ],

  /**
   * Execute an action
   * @param {string} actionId - Action ID
   * @param {Object} config - Action configuration
   * @param {Object} ingredients - Data from trigger
   * @returns {Promise<Object>} Action result
   */
  async executeAction(actionId, config, ingredients) {
    logger.debug({ actionId, config, ingredients }, 'Executing storage action');

    switch (actionId) {
      case 'write_csv':
        return await this.writeToCsv(config, ingredients);
      default:
        throw new Error(`Unknown action: ${actionId}`);
    }
  },

  /**
   * Write data to CSV file
   * @param {Object} config - Action config (filename, columns)
   * @param {Object} ingredients - Data from ANY trigger
   * @returns {Promise<Object>} Write result
   */
  async writeToCsv(config, ingredients) {
    const { filename = 'data.csv', columns } = config;

    // Pass ALL ingredients directly - no hardcoded field mapping
    const data = {
      timestamp: new Date().toISOString(),
      ...ingredients,
    };

    // If no columns specified, auto-detect from ingredients
    const writeColumns =
      columns && columns.length > 0
        ? columns
        : ['timestamp', ...Object.keys(ingredients).filter((k) => k !== 'timestamp')];

    const result = await writeToCSV({
      filename,
      data,
      columns: writeColumns,
    });

    if (result.success) {
      logger.info(
        {
          filename,
          columns: writeColumns,
        },
        'CSV write action completed'
      );
    } else {
      logger.error(
        {
          filename,
          error: result.error,
        },
        'CSV write action failed'
      );
    }

    return result;
  },

  /**
   * Read data from CSV file
   * @param {string} filename - CSV filename
   * @returns {Promise<Object>} Read result with rows
   */
  async readFromCsv(filename) {
    return await readCSV(filename);
  },

  /**
   * Initialize the service
   */
  async initialize() {
    const config = getServiceConfig('storage');

    // Ensure data directory exists
    ensureDirectoryExists(config.dataDirectory || './data');

    logger.info(
      {
        dataDirectory: config.dataDirectory,
        csvOutputPath: config.csvOutputPath,
      },
      'Storage service initialized'
    );
  },

  /**
   * Shutdown the service
   */
  async shutdown() {
    logger.info('Storage service shutdown');
  },
};
