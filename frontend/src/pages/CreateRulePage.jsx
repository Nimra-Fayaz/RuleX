/**
 * Create Rule Page
 * Multi-step wizard: Basics → Triggers → Actions → Review & Save
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';
import { useWizardStore } from '@/features/rules/stores/wizardStore';
import { useCreateRule } from '@/features/rules/hooks/useRuleMutations';
import Stepper from '@/shared/components/ui/Stepper';
import StepBasics from '@/features/rules/components/wizard/StepBasics';
import StepTriggers from '@/features/rules/components/wizard/StepTriggers';
import StepActions from '@/features/rules/components/wizard/StepActions';
import StepReview from '@/features/rules/components/wizard/StepReview';

const WIZARD_STEPS = [
  { id: 'basics', label: 'Details' },
  { id: 'triggers', label: 'Triggers' },
  { id: 'actions', label: 'Actions' },
  { id: 'review', label: 'Review' },
];

export default function CreateRulePage() {
  const navigate = useNavigate();
  const step = useWizardStore((s) => s.step);
  const getPayload = useWizardStore((s) => s.getPayload);
  const reset = useWizardStore((s) => s.reset);
  const createMutation = useCreateRule();

  // Reset wizard when entering the page
  useEffect(() => {
    reset();
    return () => reset();
  }, [reset]);

  const handleSubmit = () => {
    const payload = getPayload();
    createMutation.mutate(payload, {
      onSuccess: () => {
        reset();
        navigate(ROUTES.RULES);
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Create Rule</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Set up an automation rule by connecting triggers to actions.
        </p>
      </div>

      {/* Stepper */}
      <Stepper steps={WIZARD_STEPS} currentStep={step} />

      {/* Step content */}
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6">
        {step === 0 && <StepBasics />}
        {step === 1 && <StepTriggers />}
        {step === 2 && <StepActions />}
        {step === 3 && (
          <StepReview
            onSubmit={handleSubmit}
            isSubmitting={createMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}
