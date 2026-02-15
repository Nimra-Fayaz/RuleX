/**
 * Service Interface Definition
 * Defines the structure all services must follow
 */

const { validateTriggers } = require('./trigger.interface');
const { validateActions } = require('./action.interface');

/**
 * @typedef {'WEATHER' | 'HEATING' | 'STORAGE' | 'TIME' | 'PRESENCE' | 'NOTIFICATION'} ServiceType
 */

/**
 * @typedef {'HTTP' | 'MQTT' | 'INTERNAL'} Protocol
 */

/**
 * @typedef {Object} ServiceDefinition
 * @property {string} id - Unique service identifier
 * @property {string} name - Human-readable display name
 * @property {string} description - Detailed description of the service
 * @property {ServiceType} serviceType - Type of service
 * @property {Protocol} protocol - Primary communication protocol
 * @property {Object} [connectionConfig] - Protocol-specific connection settings
 * @property {import('./trigger.interface').TriggerDefinition[]} triggers - Available triggers
 * @property {import('./action.interface').ActionDefinition[]} actions - Available actions
 * @property {function(): Promise<void>} [initialize] - Called on service startup
 * @property {function(): Promise<void>} [shutdown] - Called on service shutdown
 */

/**
 * Required fields for all services
 */
const REQUIRED_SERVICE_FIELDS = ['id', 'name', 'description', 'serviceType', 'protocol'];

/**
 * Valid service types
 */
const VALID_SERVICE_TYPES = ['WEATHER', 'HEATING', 'STORAGE', 'TIME', 'PRESENCE', 'NOTIFICATION', 'SENSOR'];

/**
 * Valid protocols
 */
const VALID_PROTOCOLS = ['HTTP', 'MQTT', 'INTERNAL'];

/**
 * Validate a service definition
 * @param {ServiceDefinition} service - Service to validate
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
function validateService(service) {
  const errors = [];
  const warnings = [];
  const serviceId = service?.id || 'unknown';

  // Check required fields
  for (const field of REQUIRED_SERVICE_FIELDS) {
    if (!service[field]) {
      errors.push(`[${serviceId}] Missing required field: ${field}`);
    }
  }

  // Validate id format
  if (service.id && !/^[a-z][a-z0-9_]*$/.test(service.id)) {
    errors.push(`[${serviceId}] Invalid id format. Use lowercase alphanumeric with underscores.`);
  }

  // Validate serviceType
  if (service.serviceType && !VALID_SERVICE_TYPES.includes(service.serviceType)) {
    warnings.push(
      `[${serviceId}] Unknown serviceType: ${service.serviceType}. Known types: ${VALID_SERVICE_TYPES.join(', ')}`
    );
  }

  // Validate protocol
  if (service.protocol && !VALID_PROTOCOLS.includes(service.protocol)) {
    warnings.push(
      `[${serviceId}] Unknown protocol: ${service.protocol}. Known protocols: ${VALID_PROTOCOLS.join(', ')}`
    );
  }

  // Validate triggers array exists
  if (!service.triggers) {
    warnings.push(`[${serviceId}] No triggers defined`);
  } else if (!Array.isArray(service.triggers)) {
    errors.push(`[${serviceId}] triggers must be an array`);
  } else if (service.triggers.length > 0) {
    const triggerResult = validateTriggers(service.triggers, serviceId);
    errors.push(...triggerResult.errors);
  }

  // Validate actions array exists
  if (!service.actions) {
    warnings.push(`[${serviceId}] No actions defined`);
  } else if (!Array.isArray(service.actions)) {
    errors.push(`[${serviceId}] actions must be an array`);
  } else if (service.actions.length > 0) {
    const actionResult = validateActions(service.actions, serviceId);
    errors.push(...actionResult.errors);
  }

  // Check that service has at least triggers OR actions
  const hasTriggers = service.triggers && service.triggers.length > 0;
  const hasActions = service.actions && service.actions.length > 0;
  if (!hasTriggers && !hasActions) {
    warnings.push(`[${serviceId}] Service has no triggers or actions`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

module.exports = {
  REQUIRED_SERVICE_FIELDS,
  VALID_SERVICE_TYPES,
  VALID_PROTOCOLS,
  validateService,
};
