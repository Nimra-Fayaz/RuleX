const triggers = [
  {
    id: 'temperature',
    name: 'Temperature',
    description: 'Triggers based on current temperature',
    field: 'main.temp',
    valueType: 'number',
    unit: '°C',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 20,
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
          minimum: -50,
          maximum: 60,
          description: 'Temperature threshold in Celsius',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'feels_like',
    name: 'Feels Like Temperature',
    description: 'Triggers based on perceived temperature',
    field: 'main.feels_like',
    valueType: 'number',
    unit: '°C',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 20,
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
          minimum: -50,
          maximum: 60,
          description: 'Feels like temperature threshold in Celsius',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'temp_min',
    name: 'Minimum Temperature',
    description: 'Triggers based on minimum temperature',
    field: 'main.temp_min',
    valueType: 'number',
    unit: '°C',
    operators: ['gt', 'lt', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 15,
    configSchema: {
      type: 'object',
      properties: {
        operator: {
          type: 'string',
          enum: ['gt', 'lt', 'gte', 'lte'],
          description: 'Comparison operator',
        },
        value: {
          type: 'number',
          minimum: -50,
          maximum: 60,
          description: 'Minimum temperature threshold in Celsius',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'temp_max',
    name: 'Maximum Temperature',
    description: 'Triggers based on maximum temperature',
    field: 'main.temp_max',
    valueType: 'number',
    unit: '°C',
    operators: ['gt', 'lt', 'gte', 'lte'],
    defaultOperator: 'gt',
    defaultValue: 25,
    configSchema: {
      type: 'object',
      properties: {
        operator: {
          type: 'string',
          enum: ['gt', 'lt', 'gte', 'lte'],
          description: 'Comparison operator',
        },
        value: {
          type: 'number',
          minimum: -50,
          maximum: 60,
          description: 'Maximum temperature threshold in Celsius',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'humidity',
    name: 'Humidity',
    description: 'Triggers based on relative humidity',
    field: 'main.humidity',
    valueType: 'number',
    unit: '%',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'gt',
    defaultValue: 70,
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
          description: 'Humidity threshold in percentage',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'pressure',
    name: 'Atmospheric Pressure',
    description: 'Triggers based on atmospheric pressure',
    field: 'main.pressure',
    valueType: 'number',
    unit: 'hPa',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 1000,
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
          minimum: 870,
          maximum: 1085,
          description: 'Pressure threshold in hPa',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'sea_level_pressure',
    name: 'Sea Level Pressure',
    description: 'Triggers based on sea level pressure',
    field: 'main.sea_level',
    valueType: 'number',
    unit: 'hPa',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 1013,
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
          minimum: 870,
          maximum: 1085,
          description: 'Sea level pressure threshold in hPa',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'ground_level_pressure',
    name: 'Ground Level Pressure',
    description: 'Triggers based on ground level pressure',
    field: 'main.grnd_level',
    valueType: 'number',
    unit: 'hPa',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 1000,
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
          minimum: 870,
          maximum: 1085,
          description: 'Ground level pressure threshold in hPa',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'visibility',
    name: 'Visibility',
    description: 'Triggers based on visibility distance',
    field: 'visibility',
    valueType: 'number',
    unit: 'meters',
    operators: ['gt', 'lt', 'gte', 'lte'],
    defaultOperator: 'lt',
    defaultValue: 5000,
    configSchema: {
      type: 'object',
      properties: {
        operator: {
          type: 'string',
          enum: ['gt', 'lt', 'gte', 'lte'],
          description: 'Comparison operator',
        },
        value: {
          type: 'number',
          minimum: 0,
          maximum: 10000,
          description: 'Visibility threshold in meters',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'cloud_coverage',
    name: 'Cloud Coverage',
    description: 'Triggers based on cloudiness percentage',
    field: 'clouds.all',
    valueType: 'number',
    unit: '%',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'gt',
    defaultValue: 50,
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
          description: 'Cloud coverage threshold in percentage',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'wind_speed',
    name: 'Wind Speed',
    description: 'Triggers based on wind speed',
    field: 'wind.speed',
    valueType: 'number',
    unit: 'm/s',
    operators: ['gt', 'lt', 'eq', 'gte', 'lte'],
    defaultOperator: 'gt',
    defaultValue: 10,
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
          maximum: 120,
          description: 'Wind speed threshold in m/s',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'wind_direction',
    name: 'Wind Direction',
    description: 'Triggers based on wind direction',
    field: 'wind.deg',
    valueType: 'number',
    unit: 'degrees',
    operators: ['eq', 'gte', 'lte'],
    defaultOperator: 'eq',
    defaultValue: 180,
    configSchema: {
      type: 'object',
      properties: {
        operator: {
          type: 'string',
          enum: ['eq', 'gte', 'lte'],
          description: 'Comparison operator',
        },
        value: {
          type: 'number',
          minimum: 0,
          maximum: 360,
          description: 'Wind direction in degrees (0=N, 90=E, 180=S, 270=W)',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'weather_condition',
    name: 'Weather Condition',
    description: 'Triggers based on weather condition',
    field: 'weather[0].main',
    valueType: 'string',
    unit: null,
    operators: ['eq', 'neq'],
    defaultOperator: 'eq',
    defaultValue: 'Rain',
    configSchema: {
      type: 'object',
      properties: {
        operator: {
          type: 'string',
          enum: ['eq', 'neq'],
          description: 'Comparison operator (equals or not equals)',
        },
        value: {
          type: 'string',
          enum: [
            'Clear',
            'Clouds',
            'Rain',
            'Drizzle',
            'Thunderstorm',
            'Snow',
            'Mist',
            'Fog',
            'Haze',
            'Dust',
            'Smoke',
          ],
          description: 'Weather condition to match',
        },
      },
      required: ['operator', 'value'],
    },
  },
  {
    id: 'sun_position',
    name: 'Sun Position',
    description: 'Triggers at sunrise or sunset',
    field: 'sys',
    valueType: 'string',
    unit: null,
    operators: ['eq'],
    defaultOperator: 'eq',
    defaultValue: 'sunrise',
    configSchema: {
      type: 'object',
      properties: {
        value: {
          type: 'string',
          enum: ['sunrise', 'sunset'],
          description: 'Sun event to trigger on',
        },
      },
      required: ['value'],
    },
  },
  {
    id: 'todays_weather_report',
    name: "Today's Weather Report",
    description:
      "Retrieves today's current weather report at the time you specify for your chosen location",
    triggerType: 'SCHEDULED',
    configSchema: {
      type: 'object',
      properties: {
        time: {
          type: 'string',
          pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$',
          description: 'Time of day to fetch the report (HH:MM, 24-hour)',
          placeholder: '08:00',
        },
        location: {
          type: 'object',
          description: 'Location to fetch weather for',
        },
      },
      required: ['time', 'location'],
    },
    provides: [
      'temperature', 'feelsLike', 'tempMin', 'tempMax',
      'humidity', 'pressure', 'windSpeed', 'windDirection',
      'visibility', 'clouds', 'condition', 'conditionDetail',
      'location', 'country', 'sunrise', 'sunset',
    ],
  },
  {
    id: 'tomorrows_weather_report',
    name: "Tomorrow's Weather Report",
    description:
      "Retrieves tomorrow's weather forecast at the time you specify, depending on when forecast data is updated",
    triggerType: 'SCHEDULED',
    configSchema: {
      type: 'object',
      properties: {
        time: {
          type: 'string',
          pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$',
          description: 'Time of day to fetch the forecast (HH:MM, 24-hour)',
          placeholder: '21:00',
        },
        location: {
          type: 'object',
          description: 'Location to fetch weather for',
        },
      },
      required: ['time', 'location'],
    },
    provides: [
      'temperature', 'feelsLike', 'tempMin', 'tempMax',
      'humidity', 'pressure', 'windSpeed', 'windDirection',
      'visibility', 'clouds', 'condition', 'conditionDetail',
      'location', 'country', 'sunrise', 'sunset',
    ],
  },
];

const operatorLabels = {
  gt: 'greater than (>)',
  lt: 'less than (<)',
  eq: 'equals (=)',
  gte: 'greater than or equal (≥)',
  lte: 'less than or equal (≤)',
  neq: 'not equals (≠)',
};

function evaluateTrigger(trigger, config, data) {
  const fieldValue = data[trigger.field];
  if (fieldValue === null || fieldValue === undefined) {
    return false;
  }

  const { operator, value } = config;

  switch (operator) {
    case 'gt':
      return fieldValue > value;
    case 'lt':
      return fieldValue < value;
    case 'eq':
      return fieldValue === value;
    case 'gte':
      return fieldValue >= value;
    case 'lte':
      return fieldValue <= value;
    case 'neq':
      return fieldValue !== value;
    default:
      return false;
  }
}

module.exports = {
  triggers,
  operatorLabels,
  evaluateTrigger,
};
