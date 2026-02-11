/**
 * Repository Index
 * Exports all repositories for easy importing
 */

module.exports = {
  ruleRepository: require('./rule.repository'),
  ruleLogRepository: require('./ruleLog.repository'),
  serviceRepository: require('./service.repository'),
  triggerRepository: require('./trigger.repository'),
  actionRepository: require('./action.repository'),
  sensorDataRepository: require('./sensorData.repository'),
};

