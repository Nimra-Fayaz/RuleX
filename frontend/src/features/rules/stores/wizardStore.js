// Wizard store – multi-step rule creation state

import { create } from 'zustand';

const AUTO_CONFIG = {
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

const AUTO_OPERATOR_TRIGGERS = {
  weather_condition: 'eq',
  sun_position: 'eq',
  sensor_temperature: 'gt',
  sensor_humidity: 'gt',
};

function prefillFromSchema(schema, overrides = {}) {
  const config = { ...overrides };
  if (!schema?.properties) return config;

  for (const [key, prop] of Object.entries(schema.properties)) {
    if (key in config) continue;

    if (prop.default !== undefined) {
      config[key] = prop.default;
    } else if (prop.placeholder && prop.type === 'string') {
      config[key] = prop.placeholder;
    }
  }
  return config;
}

const TRIGGER_MESSAGE_TEMPLATES = {
  temperature:             '*Alert!*\nTemperature: {{temperature}}°C\nFeels like: {{feelsLike}}°C\nLocation: {{location}}',
  feels_like:              '*Alert!*\nFeels like: {{feelsLike}}°C (actual {{temperature}}°C)\nLocation: {{location}}',
  temp_min:                'Min temperature: {{tempMin}}°C in {{location}}',
  temp_max:                'Max temperature: {{tempMax}}°C in {{location}}',
  humidity:                'Humidity: {{humidity}}% in {{location}}\nTemperature: {{temperature}}°C',
  pressure:                'Pressure: {{pressure}} hPa in {{location}}',
  wind_speed:              'Wind speed: {{windSpeed}} m/s in {{location}}',
  wind_direction:          'Wind direction: {{windDirection}}° in {{location}}',
  visibility:              'Visibility: {{visibility}}m in {{location}}',
  cloud_coverage:          'Cloud coverage: {{clouds}}% in {{location}}',
  weather_condition:       '*Weather Alert!*\nCondition: {{condition}} ({{conditionDetail}})\nTemperature: {{temperature}}°C\nLocation: {{location}}',
  sun_position:            'Sun position update for {{location}}\nSunrise: {{sunrise}}\nSunset: {{sunset}}',
  sea_level_pressure:      'Sea-level pressure: {{pressure}} hPa in {{location}}',
  ground_level_pressure:   'Ground-level pressure: {{pressure}} hPa in {{location}}',

  todays_weather_report:    "Today's weather for {{location}}\nTemperature: {{temperature}}°C (feels like {{feelsLike}}°C)\nCondition: {{condition}} — {{conditionDetail}}\nHumidity: {{humidity}}%\nWind: {{windSpeed}} m/s",
  tomorrows_weather_report: "Tomorrow's forecast for {{location}}\nTemperature: {{temperature}}°C ({{tempMin}}°C – {{tempMax}}°C)\nCondition: {{condition}} — {{conditionDetail}}\nHumidity: {{humidity}}%\nWind: {{windSpeed}} m/s",

  interval:    'Scheduled task executed at {{timestamp}}',
  daily:       'Daily task ran at {{scheduledTime}}',
  weekly:      'Weekly task ran on {{dayOfWeek}} at {{scheduledTime}}',
  sunrise:     'Sunrise triggered at {{timestamp}}',
  sunset:      'Sunset triggered at {{timestamp}}',
  cron:        'Cron job executed at {{timestamp}}',

  presence_detected:  'Presence detected in {{zone}} at {{timestamp}}',
  no_presence:        'No presence detected for {{duration}} minutes since {{lastPresenceAt}}',
  sensor_temperature: 'Room temperature: {{sensorTemperature}}°C in {{zone}}',
  sensor_humidity:    'Room humidity: {{sensorHumidity}}% in {{zone}}',
};

const DEFAULT_MESSAGE = 'Rule triggered at {{timestamp}}';

function buildActionOverrides(actionSchema, trigger) {
  const overrides = {};
  if (!trigger || !actionSchema?.properties) return overrides;

  const template = TRIGGER_MESSAGE_TEMPLATES[trigger.registryId] || DEFAULT_MESSAGE;

  if (actionSchema.properties.message) {
    overrides.message = template;
  }

  if (actionSchema.properties.subject) {
    const triggerLabel = trigger.triggerName || 'Rule';
    overrides.subject = `${triggerLabel} alert from RuleX`;
  }
  if (actionSchema.properties.body) {
    overrides.body = template;
  }

  return overrides;
}

const INITIAL_STATE = {
  step: 0,
  ruleName: '',
  description: '',
  priority: 0,
  isActive: true,
  trigger: null,
  action: null,
};

export const useWizardStore = create((set, get) => ({
  ...INITIAL_STATE,

  nextStep: () => set((s) => ({ step: Math.min(s.step + 1, 3) })),
  prevStep: () => set((s) => ({ step: Math.max(s.step - 1, 0) })),
  goToStep: (step) => set({ step }),

  setBasics: (data) =>
    set({
      ruleName: data.ruleName,
      description: data.description ?? '',
      priority: data.priority ?? 0,
      isActive: data.isActive ?? true,
    }),

  setTrigger: (trigger) => {
    const autoOp = AUTO_OPERATOR_TRIGGERS[trigger.id];
    const overrides = autoOp ? { operator: autoOp } : {};
    const initialConfig = prefillFromSchema(trigger.configSchema, overrides);

    set({
      trigger: {
        triggerId: trigger.dbId || trigger.id,
        registryId: trigger.id,
        triggerName: trigger.name,
        serviceName: trigger.serviceName,
        serviceId: trigger.serviceId,
        configSchema: trigger.configSchema,
        triggerConfig: initialConfig,
        logicalOperator: 'AND',
        triggerOrder: 0,
      },
    });
  },

  clearTrigger: () => set({ trigger: null }),

  updateTriggerConfig: (config) =>
    set((s) => ({
      trigger: s.trigger
        ? { ...s.trigger, triggerConfig: { ...s.trigger.triggerConfig, ...config } }
        : null,
    })),

  setAction: (action) => {
    const trigger = get().trigger;
    const smartOverrides = buildActionOverrides(action.configSchema, trigger);
    const initialConfig = prefillFromSchema(action.configSchema, smartOverrides);

    set({
      action: {
        actionId: action.dbId || action.id,
        registryId: action.id,
        actionName: action.name,
        serviceName: action.serviceName,
        serviceId: action.serviceId,
        configSchema: action.configSchema,
        actionConfig: initialConfig,
        executionOrder: 0,
      },
    });
  },

  clearAction: () => set({ action: null }),

  updateActionConfig: (config) =>
    set((s) => ({
      action: s.action
        ? { ...s.action, actionConfig: { ...s.action.actionConfig, ...config } }
        : null,
    })),

  getPayload: () => {
    const s = get();

    const mergeAuto = (config, schema) => {
      const merged = { ...config };
      if (schema?.properties) {
        for (const key of Object.keys(AUTO_CONFIG)) {
          if (key in schema.properties) {
            merged[key] = AUTO_CONFIG[key];
          }
        }
      }
      return merged;
    };

    return {
      ruleName: s.ruleName,
      description: s.description || null,
      isActive: s.isActive,
      priority: s.priority,
      triggers: s.trigger
        ? [
            {
              triggerId: s.trigger.triggerId,
              logicalOperator: s.trigger.logicalOperator,
              triggerOrder: 0,
              triggerConfig: mergeAuto(s.trigger.triggerConfig, s.trigger.configSchema),
            },
          ]
        : [],
      actions: s.action
        ? [
            {
              actionId: s.action.actionId,
              executionOrder: 0,
              actionConfig: mergeAuto(s.action.actionConfig, s.action.configSchema),
            },
          ]
        : [],
    };
  },

  reset: () => set(INITIAL_STATE),
}));

export const HIDDEN_CONFIG_FIELDS = [
  ...Object.keys(AUTO_CONFIG),
  'chatId',
  'webhookUrl',
  'username',
  'columns',
];

export const CHANNEL_ACTION_IDS = {
  send_slack: 'slack',
  send_discord: 'discord',
};

export const AUTO_OPERATOR_IDS = Object.keys(AUTO_OPERATOR_TRIGGERS);

export const isWeatherTrigger = (serviceId) => serviceId === 'weather';
