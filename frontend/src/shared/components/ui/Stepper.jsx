/**
 * Stepper Component
 * Horizontal step indicator for multi-step wizard
 */

export default function Stepper({ steps, currentStep }) {
  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLast = index === steps.length - 1;

          return (
            <li
              key={step.id || index}
              className={`relative flex items-center ${isLast ? '' : 'flex-1'}`}
            >
              {/* Step circle + label */}
              <div className="flex flex-col items-center">
                <div
                  className={`
                    flex h-8 w-8 shrink-0 items-center justify-center rounded-full
                    text-xs font-semibold transition-colors duration-200
                    ${
                      isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'border-2 border-emerald-500 bg-emerald-500/10 text-emerald-400'
                          : 'border border-slate-700 bg-slate-900 text-slate-500'
                    }
                  `}
                >
                  {isCompleted ? (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </div>
                <span
                  className={`
                    mt-1.5 text-xs font-medium whitespace-nowrap
                    ${isCurrent ? 'text-emerald-400' : isCompleted ? 'text-slate-300' : 'text-slate-500'}
                  `}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector line */}
              {!isLast && (
                <div className="mx-3 mt-[-1rem] h-px flex-1">
                  <div
                    className={`h-px w-full transition-colors duration-200 ${
                      isCompleted ? 'bg-emerald-600' : 'bg-slate-800'
                    }`}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
