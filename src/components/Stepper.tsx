import { Check } from 'lucide-react';
import { cn } from '../utils/cn';
import type { Step } from '../resume/types';

export const STEPS: { id: Step; label: string; short: string }[] = [
  { id: 1, label: 'Choose Template', short: 'Start' },
  { id: 2, label: 'Add Details', short: 'Details' },
  { id: 3, label: 'Preview & Check', short: 'Preview' },
  { id: 4, label: 'Download', short: 'Download' },
];

export function Stepper({ current, onSelect }: {
  current: Step;
  onSelect: (step: Step) => void;
}) {
  return <nav aria-label="Resume builder steps" className="w-full">
    <ol className="grid grid-cols-4 gap-1.5 sm:gap-3">
      {STEPS.map(step => {
        const active = step.id === current;
        const completed = step.id < current;
        return <li key={step.id} className="min-w-0">
          <button type="button" onClick={() => onSelect(step.id)}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'flex w-full items-center gap-1 rounded-xl border px-1.5 py-2 text-left transition-colors sm:gap-2 sm:px-3.5 sm:py-2.5',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
              active ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
            )}>
            <span className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold sm:h-6 sm:w-6 sm:text-xs',
              active ? 'bg-emerald-700 text-white' : completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500',
            )}>
              {completed ? <Check size={12} aria-hidden="true" /> : step.id}
            </span>
            <span className="min-w-0 truncate text-[10px] font-semibold sm:text-xs">
              <span className="lg:hidden">{step.short}</span>
              <span className="hidden lg:inline">{step.label}</span>
            </span>
          </button>
        </li>;
      })}
    </ol>
  </nav>;
}
