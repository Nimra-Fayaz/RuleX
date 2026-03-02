/**
 * BaseService - Abstract base class for all RuleX service plugins.
 *
 * Every service MUST extend this class and provide identity metadata
 * (id, name, description, serviceType) via the super() constructor call.
 *
 * Subclasses define triggers/actions by setting this.triggers / this.actions
 * in their own constructor, or by overriding the getters for dynamic values.
 *
 * Override any lifecycle or execution methods as needed.
 */

class BaseService {
  /**
   * @param {Object} config
   * @param {string} config.id            - Unique service identifier (lowercase, [a-z0-9_])
   * @param {string} config.name          - Human-readable display name
   * @param {string} config.description   - What the service does
   * @param {string} config.serviceType   - Type enum (WEATHER, SENSOR, STORAGE, TIME, NOTIFICATION, HEATING)
   * @param {string} [config.protocol]    - Communication protocol (HTTP | MQTT | INTERNAL). Default: INTERNAL
   * @param {Object} [config.connectionConfig] - Protocol-specific connection settings
   * @param {string} [config.version]     - Semver version string
   */
  constructor({
    id,
    name,
    description,
    serviceType,
    protocol = 'INTERNAL',
    connectionConfig,
    version,
  } = {}) {
    if (new.target === BaseService) {
      throw new Error('BaseService is abstract and cannot be instantiated directly');
    }

    if (!id) throw new Error('Service must provide an id');
    if (!name) throw new Error('Service must provide a name');
    if (!description) throw new Error('Service must provide a description');
    if (!serviceType) throw new Error('Service must provide a serviceType');

    this.id = id;
    this.name = name;
    this.description = description;
    this.serviceType = serviceType;
    this.protocol = protocol;
    if (connectionConfig) this.connectionConfig = connectionConfig;
    if (version) this.version = version;
  }

  /** Override or set this.triggers in the subclass constructor. */
  get triggers() {
    return this._triggers || [];
  }

  set triggers(val) {
    this._triggers = val;
  }

  /** Override or set this.actions in the subclass constructor. */
  get actions() {
    return this._actions || [];
  }

  set actions(val) {
    this._actions = val;
  }

  /** Called once at system startup after registration. */
  async initialize() {}

  /** Called when the system is shutting down. */
  async shutdown() {}

  /**
   * Execute a service action.
   * @param {string} _actionId     - Action identifier
   * @param {Object} _config       - User-provided action configuration
   * @param {Object} _ingredients  - Data from the trigger(s)
   * @returns {Promise<Object>}    - { success: boolean, ... }
   */
  async executeAction(_actionId, _config, _ingredients) {
    throw new Error(`Service "${this.id}" does not implement executeAction`);
  }

  /**
   * Provide runtime data for a trigger (used by scheduled / time-based triggers).
   * @param {Object} _trigger - Trigger definition
   * @param {Object} _config  - Trigger configuration
   * @returns {Object}         Key-value ingredients
   */
  getTriggerData(_trigger, _config) {
    return { timestamp: new Date().toISOString() };
  }

  /**
   * Return scheduling configuration for a trigger.
   * @param {Object} _trigger - Trigger definition
   * @param {Object} _config  - Trigger configuration
   * @returns {Object|null}    { scheduleType, scheduleConfig } or null
   */
  getScheduleConfig(_trigger, _config) {
    return null;
  }

  /**
   * Evaluate whether a trigger should fire based on current state.
   * Used for event / condition triggers (e.g. sensor data).
   * @param {Object} _trigger - Trigger definition
   * @param {Object} _config  - Trigger configuration
   * @returns {Object}         { fired: boolean, data?: Object }
   */
  checkTrigger(_trigger, _config) {
    return { fired: false };
  }
}

module.exports = BaseService;
