/**
 * MQTT Module Exports
 * Central export point for MQTT functionality
 */

const mqttClient = require('./mqttClient');
const { 
  mqttConfig, 
  getMqttClientOptions, 
  resolveTopic, 
  isConfigured,
  validateConfig 
} = require('../config/mqtt.config');

module.exports = {
  // Client instance
  mqttClient,
  
  // Configuration
  mqttConfig,
  getMqttClientOptions,
  resolveTopic,
  isConfigured,
  validateConfig,
};

