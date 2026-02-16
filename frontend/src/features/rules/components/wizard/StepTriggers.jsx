import { useState, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  useWizardStore,
  HIDDEN_CONFIG_FIELDS,
  AUTO_OPERATOR_IDS,
  isWeatherTrigger,
} from '../../stores/wizardStore';
import { useTriggers } from '@/shared/hooks/useServices';
import ServiceSelector from '../ServiceSelector';
import DynamicFormFields, { validateConfig } from '../DynamicFormFields';
import LocationPicker from '../LocationPicker';
import Button from '@/shared/components/ui/Button';
import Badge from '@/shared/components/ui/Badge';
import Loader from '@/shared/components/feedback/Loader';

export default function StepTriggers() {
  const { trigger, setTrigger, clearTrigger, updateTriggerConfig, prevStep, nextStep } =
    useWizardStore();

  const { data: allTriggers, isLoading } = useTriggers();
  const [configErrors, setConfigErrors] = useState({});
  const [locationError, setLocationError] = useState('');

  const hideFields = useMemo(() => {
    const fields = [...HIDDEN_CONFIG_FIELDS];
    if (trigger && AUTO_OPERATOR_IDS.includes(trigger.registryId)) {
      fields.push('operator');
    }
    if (trigger && (isWeatherTrigger(trigger.serviceId) || trigger.configSchema?.properties?.location)) {
      fields.push('location');
    }
    return fields;
  }, [trigger]);

  const isWeather = trigger && isWeatherTrigger(trigger.serviceId);

  const hasLocationField = trigger?.configSchema?.properties?.location != null;
  const showLocationPicker = isWeather || hasLocationField;

  const handleNext = useCallback(() => {
    if (!trigger) {
      toast.error('Please select a trigger first');
      return;
    }

    // Location is ALWAYS required for triggers that show the location picker
    if (showLocationPicker && !trigger.triggerConfig?.location?.lat) {
      setLocationError('Please select a location');
      toast.error('Please select a location to continue');
      return;
    }

    if (trigger.configSchema) {
      const errors = validateConfig(trigger.configSchema, trigger.triggerConfig, hideFields);
      if (Object.keys(errors).length > 0) {
        setConfigErrors(errors);
        toast.error('Please fill in the required fields');
        return;
      }
    }

    setConfigErrors({});
    setLocationError('');
    nextStep();
  }, [trigger, showLocationPicker, hideFields, nextStep]);

  const handleConfigChange = useCallback(
    (config) => {
      updateTriggerConfig(config);
      if (Object.keys(configErrors).length > 0) {
        setConfigErrors((prev) => {
          const updated = { ...prev };
          for (const key of Object.keys(config)) {
            if (config[key] !== '' && config[key] !== null && config[key] !== undefined) {
              delete updated[key];
            }
          }
          return updated;
        });
      }
    },
    [updateTriggerConfig, configErrors],
  );

  const handleLocationChange = useCallback(
    (loc) => {
      setLocationError('');
      updateTriggerConfig({ ...trigger.triggerConfig, location: loc });
    },
    [trigger, updateTriggerConfig],
  );

  const handleClearTrigger = useCallback(() => {
    clearTrigger();
    setConfigErrors({});
    setLocationError('');
  }, [clearTrigger]);

  return (
    <div className="space-y-6">
      {trigger && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-300">Selected Trigger</h3>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white">{trigger.triggerName}</p>
                <Badge variant="info">{trigger.serviceName}</Badge>
              </div>

              <button
                type="button"
                onClick={handleClearTrigger}
                className="shrink-0 rounded-lg p-1 text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                title="Change trigger"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {trigger.configSchema && (
              <div className="mt-3 border-t border-white/[0.06] pt-3">
                <p className="mb-2 text-xs font-medium text-slate-500">Configuration</p>
                <DynamicFormFields
                  schema={trigger.configSchema}
                  values={trigger.triggerConfig}
                  onChange={handleConfigChange}
                  hideFields={hideFields}
                  errors={configErrors}
                />
              </div>
            )}

            {showLocationPicker && (
              <div className="mt-4 border-t border-white/[0.06] pt-4">
                <LocationPicker
                  location={trigger.triggerConfig?.location}
                  onChange={handleLocationChange}
                  error={locationError}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {!trigger && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-300">Choose a trigger</h3>
          <p className="mb-4 text-xs text-slate-500">
            A trigger defines when your rule should run.
          </p>

          {isLoading ? (
            <Loader />
          ) : (
            <ServiceSelector
              items={allTriggers || []}
              onSelect={setTrigger}
              type="trigger"
            />
          )}
        </div>
      )}

      {!trigger && !isLoading && (
        <p className="text-center text-xs text-amber-400/80">
          You must select a trigger to continue.
        </p>
      )}

      <div className="flex items-center justify-between border-t border-white/[0.04] pt-4">
        <Button variant="ghost" onClick={prevStep}>
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back
        </Button>

        <Button onClick={handleNext} disabled={!trigger}>
          Next: Action
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Button>
      </div>
    </div>
  );
}
