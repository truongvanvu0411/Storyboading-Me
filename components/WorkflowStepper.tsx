import React from 'react';
import { WorkflowStage } from '../types';

export interface WorkflowStep {
  stage: WorkflowStage;
  shortLabel: string;
  title: string;
  description: string;
  summary: string;
  state: 'active' | 'complete' | 'available' | 'locked' | 'attention';
}

interface WorkflowStepperProps {
  steps: WorkflowStep[];
  onStepClick: (stage: WorkflowStage) => void;
}

const stateStyles: Record<WorkflowStep['state'], string> = {
  active: 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-[0_18px_40px_rgba(0,82,255,0.18)]',
  complete: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  available: 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:bg-white',
  locked: 'border-[var(--border)] bg-[var(--surface-alt)] text-slate-400',
  attention: 'border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-300',
};

const dotStyles: Record<WorkflowStep['state'], string> = {
  active: 'bg-white/20 text-white',
  complete: 'bg-emerald-600 text-white',
  available: 'bg-[var(--surface-alt)] text-[var(--accent)]',
  locked: 'bg-white text-slate-400',
  attention: 'bg-amber-600 text-white',
};

const WorkflowStepper: React.FC<WorkflowStepperProps> = ({ steps, onStepClick }) => {
  const activeIndex = steps.findIndex((step) => step.state === 'active');
  const activeStep = activeIndex >= 0 ? steps[activeIndex] : null;

  return (
    <div className="sticky top-[88px] z-30 lab-panel overflow-hidden shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">Workflow Stepper</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold uppercase tracking-[-0.05em] text-[var(--text)]">Review Progress</h2>
              <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">
                {activeStep ? `Now editing ${activeStep.title}` : 'No stage selected'}
              </span>
            </div>
          </div>
          {activeStep && <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">{activeStep.shortLabel}</span>}
        </div>
      </div>

      <div className="overflow-x-auto px-4 py-3 sm:px-5">
        <div className="flex min-w-max gap-2 lg:min-w-0 lg:flex-wrap">
        {steps.map((step, index) => {
          const disabled = step.state === 'locked';
          const statusLabel =
            step.state === 'active' ? 'Current'
            : step.state === 'complete' ? 'Ready'
            : step.state === 'attention' ? 'Review'
            : step.state === 'locked' ? 'Locked'
            : 'Open';

          return (
            <button
              key={step.stage}
              type="button"
              onClick={() => !disabled && onStepClick(step.stage)}
              disabled={disabled}
              aria-label={`Open ${step.title} step`}
              aria-current={step.state === 'active' ? 'step' : undefined}
              className={`group min-w-[160px] flex-1 border px-3 py-3 text-left transition-colors lg:min-w-[170px] ${stateStyles[step.state]}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className={`flex h-8 w-8 items-center justify-center border border-current/20 font-mono text-[10px] font-bold uppercase tracking-tight ${dotStyles[step.state]}`}>
                  {String(index + 1).padStart(2, '0')}
                </div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-tight">{statusLabel}</span>
              </div>

              <div className="mt-3 space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase tracking-tight opacity-80">{step.shortLabel}</div>
                <div className="text-base font-extrabold uppercase tracking-[-0.04em]">{step.title}</div>
              </div>
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
};

export default WorkflowStepper;
