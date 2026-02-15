/**
 * MQTT Module Exports
 * Central export point for MQTT functionality.
 *
 * @module mqtt
 *
 * Usage:
 *   const { mqttClient, resolveTopic } = require('./mqtt');
 *   await mqttClient.connect();
 *   await mqttClient.publish(resolveTopic(mqttConfig.topics.heating.command, { zone: 'kitchen' }), payload);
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

