/**
 * Service Registry
 * Discovers and manages plugin services
 */

class ServiceRegistry {
  constructor() {
    this.services = new Map();
  }

  /**
   * Register a service
   * @param {object} service - Service definition
   */
  register(service) {
    // TODO: Implement
    this.services.set(service.id, service);
  }

  /**
   * Auto-discover services from the services directory
   * @param {string} servicesPath - Path to services directory
   */
  autoDiscover(servicesPath) {
    // TODO: Implement - scan directory and register services
    void servicesPath;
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
   * Get all triggers from all services
   * @returns {Array} Array of triggers
   */
  getAllTriggers() {
    // TODO: Implement
    return [];
  }

  /**
   * Get all actions from all services
   * @returns {Array} Array of actions
   */
  getAllActions() {
    // TODO: Implement
    return [];
  }
}

module.exports = new ServiceRegistry();
