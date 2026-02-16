import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useWizardStore } from '../../stores/wizardStore';
import { Input } from '@/shared/components/ui/Input';
import { Textarea } from '@/shared/components/ui/Input';
import Toggle from '@/shared/components/ui/Toggle';
import Button from '@/shared/components/ui/Button';

const schema = z.object({
  ruleName: z.string().min(3, 'Name must be at least 3 characters').max(150),
  description: z.string().max(1000).optional(),
  priority: z.coerce.number().int().min(0, 'Min is 0').max(5, 'Max is 5').default(0),
});

export default function StepBasics() {
  const { ruleName, description, priority, isActive, setBasics, nextStep } =
    useWizardStore();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { ruleName, description, priority },
  });

  // Sync form with wizard store when values change (for edit mode)
  useEffect(() => {
    // Only reset if ruleName has a value (indicates data is loaded for edit)
    if (ruleName) {
      reset({ ruleName, description: description || '', priority: priority || 0 });
    }
  }, [ruleName, description, priority, reset]);

  const onSubmit = (data) => {
    setBasics({ ...data, isActive });
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Input
        label="Rule Name *"
        placeholder="e.g. Daily weather report at 8am"
        maxLength={150}
        error={errors.ruleName?.message}
        hint="Required - minimum 3 characters"
        {...register('ruleName')}
      />

      <Textarea
        label="Description"
        placeholder="What does this rule do? (optional)"
        rows={3}
        maxLength={1000}
        error={errors.description?.message}
        hint="Optional"
        {...register('description')}
      />

      <Input
        label="Priority (0-5)"
        type="number"
        min={0}
        max={5}
        step={1}
        placeholder="0"
        hint="Optional - Higher values run first (default: 0)"
        error={errors.priority?.message}
        {...register('priority')}
      />

      <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
        <div>
          <p className="text-sm font-medium text-white">Active on creation</p>
          <p className="text-xs text-slate-500">Rule will start running immediately</p>
        </div>
        <Toggle
          checked={isActive}
          onChange={(val) => useWizardStore.setState({ isActive: val })}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit">
          Next: Triggers
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
          </svg>
        </Button>
      </div>
    </form>
  );
}
