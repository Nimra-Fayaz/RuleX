/**
 * Core Interfaces
 * Export all interface definitions and validators
 */

const triggerInterface = require('./trigger.interface');
const actionInterface = require('./action.interface');
const serviceInterface = require('./service.interface');

module.exports = {
  // Trigger exports
  validateTrigger: triggerInterface.validateTrigger,
  validateTriggers: triggerInterface.validateTriggers,
  VALID_OPERATORS: triggerInterface.VALID_OPERATORS,
  VALID_TRIGGER_TYPES: triggerInterface.VALID_TRIGGER_TYPES,
  REQUIRED_TRIGGER_FIELDS: triggerInterface.REQUIRED_TRIGGER_FIELDS,

  // Action exports
  validateAction: actionInterface.validateAction,
  validateActions: actionInterface.validateActions,
  VALID_ACTION_TYPES: actionInterface.VALID_ACTION_TYPES,
  REQUIRED_ACTION_FIELDS: actionInterface.REQUIRED_ACTION_FIELDS,

  // Service exports
  validateService: serviceInterface.validateService,
  VALID_SERVICE_TYPES: serviceInterface.VALID_SERVICE_TYPES,
  VALID_PROTOCOLS: serviceInterface.VALID_PROTOCOLS,
  REQUIRED_SERVICE_FIELDS: serviceInterface.REQUIRED_SERVICE_FIELDS,
};
