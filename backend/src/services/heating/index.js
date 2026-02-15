// Sensor service – PIR, DHT, MQTT device control

module.exports = {
  id: 'sensor',
  name: 'Sensor Service',
  description:
    'IoT sensor triggers (PIR presence, temperature, humidity) and device control via MQTT.',
  serviceType: 'SENSOR',
  protocol: 'MQTT',
  connectionConfig: {
    mqtt: {
      brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
      topics: {
        command: 'sensor/command',
      },
    },
    http: {
      endpoint: '/api/sensors/data',
      method: 'POST',
    },
  },

  triggers: [
    {
      id: 'presence_detected',
      name: 'Presence Detected',
      description: 'Fires when PIR sensor detects movement in the room',
      triggerType: 'EVENT',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Room / zone name (optional filter)',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
      provides: ['timestamp', 'zone', 'deviceId'],
    },
    {
      id: 'no_presence',
      name: 'No Presence for Duration',
      description: 'Fires when no movement is detected for a specified duration',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          duration_minutes: {
            type: 'number',
            description: 'Minutes without presence before triggering',
            default: 30,
            minimum: 1,
            maximum: 1440,
            placeholder: 30,
          },
        },
        required: ['duration_minutes'],
      },
      provides: ['timestamp', 'duration', 'lastPresenceAt'],
    },
    {
      id: 'sensor_temperature',
      name: 'Room Temperature',
      description: 'Fires when indoor temperature crosses a threshold (DHT sensor)',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          operator: {
            type: 'string',
            enum: ['gt', 'lt', 'eq', 'gte', 'lte'],
            description: 'Comparison operator',
          },
          value: {
            type: 'number',
            minimum: -10,
            maximum: 60,
            description: 'Temperature threshold in °C',
            placeholder: 25,
          },
        },
        required: ['operator', 'value'],
      },
      provides: ['timestamp', 'sensorTemperature', 'zone', 'deviceId'],
    },
    {
      id: 'sensor_humidity',
      name: 'Room Humidity',
      description: 'Fires when indoor humidity crosses a threshold (DHT sensor)',
      triggerType: 'CONDITION',
      configSchema: {
        type: 'object',
        properties: {
          operator: {
            type: 'string',
            enum: ['gt', 'lt', 'eq', 'gte', 'lte'],
            description: 'Comparison operator',
          },
          value: {
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'Humidity threshold in %',
            placeholder: 60,
          },
        },
        required: ['operator', 'value'],
      },
      provides: ['timestamp', 'sensorHumidity', 'zone', 'deviceId'],
    },
  ],

  actions: [
    {
      id: 'turn_on',
      name: 'Turn Heating On',
      description: 'Sends MQTT command to turn the heating on',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Target room / zone (optional)',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
    },
    {
      id: 'turn_off',
      name: 'Turn Heating Off',
      description: 'Sends MQTT command to turn the heating off',
      actionType: 'COMMAND',
      configSchema: {
        type: 'object',
        properties: {
          zone: {
            type: 'string',
            description: 'Target room / zone (optional)',
            placeholder: 'Living Room',
          },
        },
        required: [],
      },
    },
  ],

  initialize: async () => {
    // TODO: Connect to MQTT broker for publishing commands
  },

  shutdown: async () => {
    // TODO: Disconnect from MQTT broker
  },
};
