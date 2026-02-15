/**
 * CSV Write Action Handler
 * Handles the CSV write action for the rule engine
 */

const fileService = require('../fileService');
const logger = require('../../../utils/logger');

/**
 * Execute CSV write action
 * @param {Object} actionConfig - Action configuration from rule
 * @param {string} actionConfig.filePath - CSV file path (e.g., 'temperature.csv')
 * @param {boolean} actionConfig.includeTimestamp - Auto-add timestamp
 * @param {Array} actionConfig.headers - Optional custom headers
 * @param {Object} triggerData - Data from trigger execution
 * @returns {Promise<Object>} Execution result
 */
async function executeCSVWrite(actionConfig, triggerData) {
  try {
    logger.info(
      { actionConfig, triggerData },
      'Executing CSV write action'
    );

    // Validate configuration
    if (!actionConfig.filePath) {
      throw new Error('filePath is required in action configuration');
    }

    // Extract data to write
    // If triggerData has a 'data' field, use that, otherwise use the whole object
    const dataToWrite = triggerData.data || triggerData;

    // Write to CSV
    const result = await fileService.writeToCSV(actionConfig, dataToWrite);

    logger.info({ result }, 'CSV write action completed');

    return {
      success: true,
      actionType: 'CSV_WRITE',
      result,
      executedAt: new Date().toISOString(),
    };
  } catch (error) {
    logger.error(
      { error, actionConfig, triggerData },
      'CSV write action failed'
    );

    return {
      success: false,
      actionType: 'CSV_WRITE',
      error: error.message,
      executedAt: new Date().toISOString(),
    };
  }
}

module.exports = {
  executeCSVWrite,
};