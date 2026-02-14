/**
 * Service Registry
 * Discovers and manages plugin services
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const { validateService } = require('./interfaces');

class ServiceRegistry {
  constructor() {
    this.services = new Map();
    this.initialized = false;
    this.validationEnabled = true; // Can be disabled for testing
  }

  /**
   * Register a service
   * @param {object} service - Service definition
   * @param {object} [options] - Registration options
   * @param {boolean} [options.skipValidation=false] - Skip validation
   */
  register(service, options = {}) {
    if (!service.id) {
      throw new Error('Service must have an id');
    }

    // Validate service if enabled
    if (this.validationEnabled && !options.skipValidation) {
      const validation = validateService(service);

      // Log warnings
      for (const warning of validation.warnings) {
        logger.warn(warning);
      }

      // Throw on errors
      if (!validation.valid) {
        const errorMsg = `Service validation failed:\n${validation.errors.join('\n')}`;
        logger.error(
          { serviceId: service.id, errors: validation.errors },
          'Service validation failed'
        );
        throw new Error(errorMsg);
      }
    }

    this.services.set(service.id, service);
    logger.info({ serviceId: service.id, name: service.name }, 'Service registered');
  }

  /**
   * Enable or disable validation
   * @param {boolean} enabled
   */
  setValidationEnabled(enabled) {
    this.validationEnabled = enabled;
  }

  /**
   * Auto-discover services from the services directory
   * @param {string} servicesPath - Path to services directory
   */
  autoDiscover(servicesPath) {
    if (!fs.existsSync(servicesPath)) {
      logger.warn({ servicesPath }, 'Services directory not found');
      return;
    }

    const entries = fs.readdirSync(servicesPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const servicePath = path.join(servicesPath, entry.name, 'index.js');

        if (fs.existsSync(servicePath)) {
          try {
            const service = require(servicePath);
            this.register(service);
          } catch (error) {
            logger.error(
              {
                service: entry.name,
                error: error.message,
              },
              'Failed to load service'
            );
          }
        }
      }
    }

    logger.info({ count: this.services.size }, 'Service auto-discovery completed');
  }

  /**
   * Initialize all registered services
   */
  async initializeAll() {
    if (this.initialized) {
      return;
    }

    for (const [id, service] of this.services) {
      if (typeof service.initialize === 'function') {
        try {
          await service.initialize();
          logger.info({ serviceId: id }, 'Service initialized');
        } catch (error) {
          logger.error(
            {
              serviceId: id,
              error: error.message,
            },
            'Failed to initialize service'
          );
        }
      }
    }

    this.initialized = true;
  }

  /**
   * Shutdown all registered services
   */
  async shutdownAll() {
    for (const [id, service] of this.services) {
      if (typeof service.shutdown === 'function') {
        try {
          await service.shutdown();
          logger.info({ serviceId: id }, 'Service shutdown');
        } catch (error) {
          logger.error(
            {
              serviceId: id,
              error: error.message,
            },
            'Failed to shutdown service'
          );
        }
      }
    }

    this.initialized = false;
  }

  /**
   * Get a service by ID
   * @param {string} id - Service ID
   * @returns {object|undefined} Service definition
   */
  getService(id) {
    return this.services.get(id);
  }

  /**
   * Get all registered services
   * @returns {Array} Array of service definitions
   */
  getAllServices() {
    return Array.from(this.services.values());
  }

  /**
   * Get all services formatted for API response
   * @returns {Array} Array of service summaries
   */
  getAllServicesForAPI() {
    return Array.from(this.services.values()).map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      serviceType: service.serviceType,
      protocol: service.protocol,
      triggerCount: service.triggers?.length || 0,
      actionCount: service.actions?.length || 0,
    }));
  }

  /**
   * Get all triggers from all services
   * @returns {Array} Array of triggers with service context
   */
  getAllTriggers() {
    const allTriggers = [];

    for (const service of this.services.values()) {
      if (service.triggers && Array.isArray(service.triggers)) {
        for (const trigger of service.triggers) {
          allTriggers.push({
            ...trigger,
            serviceId: service.id,
            serviceName: service.name,
          });
        }
      }
    }

    return allTriggers;
  }

  /**
   * Get all actions from all services
   * @returns {Array} Array of actions with service context
   */
  getAllActions() {
    const allActions = [];

    for (const service of this.services.values()) {
      if (service.actions && Array.isArray(service.actions)) {
        for (const action of service.actions) {
          allActions.push({
            ...action,
            serviceId: service.id,
            serviceName: service.name,
          });
        }
      }
    }

    return allActions;
  }

  /**
   * Get a specific trigger by service and trigger ID
   * @param {string} serviceId - Service ID
   * @param {string} triggerId - Trigger ID
   * @returns {object|undefined} Trigger definition
   */
  getTrigger(serviceId, triggerId) {
    const service = this.services.get(serviceId);
    if (!service || !service.triggers) {
      return undefined;
    }
    return service.triggers.find((t) => t.id === triggerId);
  }

  /**
   * Get a specific action by service and action ID
   * @param {string} serviceId - Service ID
   * @param {string} actionId - Action ID
   * @returns {object|undefined} Action definition
   */
  getAction(serviceId, actionId) {
    const service = this.services.get(serviceId);
    if (!service || !service.actions) {
      return undefined;
    }
    return service.actions.find((a) => a.id === actionId);
  }
}

module.exports = new ServiceRegistry();
