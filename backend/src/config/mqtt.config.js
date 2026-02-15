/**
 * MQTT Configuration
 * Centralized configuration for MQTT broker connection.
 *
 * @module config/mqtt.config
 *
 * This module provides:
 * - Broker connection settings from environment variables
 * - Topic templates for heating/sensor/system communication
 * - Helper functions for topic resolution and validation
 */

const config = {
  // Broker connection
  brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  
  // Authentication (optional - for production)
  username: process.env.MQTT_USERNAME || null,
  password: process.env.MQTT_PASSWORD || null,

  // Client options
  clientId: process.env.MQTT_CLIENT_ID || `rulex-backend-${process.pid}`,
  
  // Connection options
  connectTimeout: parseInt(process.env.MQTT_CONNECT_TIMEOUT, 10) || 10000,
  reconnectPeriod: parseInt(process.env.MQTT_RECONNECT_PERIOD, 10) || 5000,
  keepalive: parseInt(process.env.MQTT_KEEPALIVE, 10) || 60,
  
  // Quality of Service (0 = at most once, 1 = at least once, 2 = exactly once)
  defaultQos: parseInt(process.env.MQTT_DEFAULT_QOS, 10) || 1,
  
  // Clean session - if true, broker won't store session state
  clean: process.env.MQTT_CLEAN_SESSION !== 'false',

  // Topic prefixes for organization
  topicPrefix: process.env.MQTT_TOPIC_PREFIX || 'rulex',

  // Predefined topics
  topics: {
    // Heating service
    heating: {
      command: 'rulex/heating/{zone}/command',
      status: 'rulex/heating/{zone}/status',
      all: 'rulex/heating/#',
    },
    // Presence sensors
    sensors: {
      presence: 'rulex/sensors/{deviceId}/presence',
      status: 'rulex/sensors/{deviceId}/status',
      all: 'rulex/sensors/#',
    },
    // System topics
    system: {
      status: 'rulex/system/status',
      heartbeat: 'rulex/system/heartbeat',
    },
  },
};

/**
 * Build MQTT client options for connection
 * @returns {Object} MQTT.js client options
 */
function getMqttClientOptions() {
  const options = {
    clientId: config.clientId,
    clean: config.clean,
    connectTimeout: config.connectTimeout,
    reconnectPeriod: config.reconnectPeriod,
    keepalive: config.keepalive,
  };

  // Add authentication if configured
  if (config.username && config.password) {
    options.username = config.username;
    options.password = config.password;
  }

  return options;
}

/**
 * Replace topic placeholders with actual values
 * @param {string} topicTemplate - Topic template with {placeholders}
 * @param {Object} params - Key-value pairs to replace
 * @returns {string} Resolved topic string
 */
function resolveTopic(topicTemplate, params = {}) {
  let topic = topicTemplate;
  for (const [key, value] of Object.entries(params)) {
    topic = topic.replace(`{${key}}`, value);
  }
  return topic;
}

/**
 * Check if MQTT is configured (broker URL is set)
 * @returns {boolean}
 */
function isConfigured() {
  return !!config.brokerUrl;
}

/**
 * Validate MQTT configuration
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
function validateConfig() {
  const errors = [];
  const warnings = [];

  if (!config.brokerUrl) {
    errors.push('MQTT_BROKER_URL is not configured');
  }

  if (!config.username && !config.password) {
    warnings.push('MQTT authentication is not configured (anonymous access enabled)');
  }

  if (config.defaultQos < 0 || config.defaultQos > 2) {
    errors.push('MQTT_DEFAULT_QOS must be 0, 1, or 2');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

module.exports = {
  mqttConfig: config,
  getMqttClientOptions,
  resolveTopic,
  isConfigured,
  validateConfig,
};

