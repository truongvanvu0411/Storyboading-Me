import React, { useEffect, useMemo, useState } from 'react';
import { VisualBible } from '../types';
import FloatingPanel from './FloatingPanel';

interface VisualBibleReviewProps {
  visualBible: VisualBible;
  isLoading: boolean;
  onChange: (field: keyof VisualBible, value: string) => void;
  onBack: () => void;
  onRegenerate: () => void;
  onApprove: () => void;
}

const bibleFields: Array<{ field: keyof VisualBible; label: string; code: string; summary: string }> = [
  { field: 'creativeIntent', label: 'Creative Intent', code: 'GLOBAL_INTENT', summary: 'Why this world exists and what the viewer should feel from it.' },
  { field: 'narrativeMode', label: 'Narrative Mode', code: 'MODE_LOCK', summary: 'How performance, plot, or abstraction are balanced.' },
  { field: 'visualThesis', label: 'Visual Thesis', code: 'VISUAL_THESIS', summary: 'The single visual argument the storyboard keeps returning to.' },
  { field: 'paletteStrategy', label: 'Palette Strategy', code: 'COLOR_SCRIPT', summary: 'Dominant palette, contrast logic, and color progression.' },
  { field: 'lightingDoctrine', label: 'Lighting Doctrine', code: 'LIGHTING_RULES', summary: 'What kind of light sources and mood transitions are allowed.' },
  { field: 'cameraDoctrine', label: 'Camera Doctrine', code: 'CAMERA_RULES', summary: 'Preferred camera movement, lens behavior, and coverage philosophy.' },
  { field: 'continuityRules', label: 'Continuity Rules', code: 'CONTINUITY_LOCK', summary: 'What must stay stable between scenes unless motivated otherwise.' },
  { field: 'allowedDisruptionRules', label: 'Allowed Disruption Rules', code: 'DISRUPTION_WINDOW', summary: 'Where the system is allowed to break continuity for effect.' },
  { field: 'performanceArc', label: 'Performance Arc', code: 'ENERGY_CURVE', summary: 'How on-screen performance or character intensity rises over time.' },
  { field: 'referenceSummary', label: 'Reference Summary', code: 'REFERENCE_CONTEXT', summary: 'External references and style anchors worth remembering.' },
];

const VisualBibleReview: React.FC<VisualBibleReviewProps> = ({ visualBible, isLoading, onChange, onBack, onRegenerate, onApprove }) => {
  const [activeField, setActiveField] = useState<(typeof bibleFields)[number] | null>(null);
  const [draftValue, setDraftValue] = useState('');

  useEffect(() => {
    if (!activeField) {
      setDraftValue('');
      return;
    }

    setDraftValue(visualBible[activeField.field] || '');
  }, [activeField, visualBible]);

  const headlineCards = useMemo(
    () => [
      { label: 'Visual Thesis', value: visualBible.visualThesis || 'Pending thesis review' },
      { label: 'Palette', value: visualBible.paletteStrategy || 'Pending palette direction' },
      { label: 'Continuity', value: visualBible.continuityRules || 'Pending continuity doctrine' },
    ],
    [visualBible]
  );

  const handleSaveField = () => {
    if (!activeField) {
      return;
    }

    onChange(activeField.field, draftValue);
    setActiveField(null);
  };

  return (
    <section className="space-y-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Stage_B: Visual Bible Review</div>
          <h2 className="text-4xl font-extrabold uppercase tracking-[-0.08em] text-[var(--text)] sm:text-5xl">
            Lock The World Before Scenes
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
            This is the visual rulebook for the rest of the project. Review the high-level cards first, then open floating edits only where the doctrine needs adjustment.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onBack} disabled={isLoading} className="lab-button">
            Back To Intake
          </button>
          <button type="button" onClick={onRegenerate} disabled={isLoading} className="lab-button">
            {isLoading ? 'Regenerating' : 'Regenerate Bible'}
          </button>
          <button type="button" onClick={onApprove} disabled={isLoading} className="lab-button lab-button-primary">
            {isLoading ? 'Building Beat Map' : 'Approve & Continue'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {headlineCards.map((card) => (
          <div key={card.label} className="lab-panel p-5">
            <div className="lab-label">{card.label}</div>
            <p className="mt-3 text-sm leading-7 text-slate-600">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {bibleFields.map((item) => (
          <article key={item.field} className="lab-panel p-5">
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-[var(--border)] pb-3">
              <div>
                <div className="lab-label">{item.label}</div>
                <div className="mt-2 font-mono text-[9px] uppercase tracking-tight text-slate-400">{item.code}</div>
              </div>
              <button type="button" onClick={() => setActiveField(item)} disabled={isLoading} className="lab-button px-3 py-2">
                Edit
              </button>
            </div>

            <p className="text-sm leading-6 text-slate-500">{item.summary}</p>
            <div className="mt-4 border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4 text-sm leading-7 text-slate-700">
              {visualBible[item.field] || 'No guidance defined yet.'}
            </div>
          </article>
        ))}
      </div>

      {activeField && (
        <FloatingPanel
          title={activeField.label}
          eyebrow={activeField.code}
          description={activeField.summary}
          onClose={() => setActiveField(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setActiveField(null)} className="lab-button">
                Cancel
              </button>
              <button type="button" onClick={handleSaveField} className="lab-button lab-button-primary">
                Save Changes
              </button>
            </div>
          }
        >
          <textarea
            value={draftValue}
            rows={10}
            onChange={(e) => setDraftValue(e.target.value)}
            className="lab-textarea font-mono text-[12px]"
            disabled={isLoading}
          />
        </FloatingPanel>
      )}
    </section>
  );
};

export default VisualBibleReview;
