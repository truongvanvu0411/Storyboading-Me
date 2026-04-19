import React, { useEffect, useState } from 'react';
import { BeatMapSection } from '../types';
import FloatingPanel from './FloatingPanel';

interface BeatMapReviewProps {
  beatMap: BeatMapSection[];
  isLoading: boolean;
  onChange: (index: number, field: keyof BeatMapSection, value: string | number) => void;
  onBack: () => void;
  onRegenerate: () => void;
  onApprove: () => void;
}

const BeatMapReview: React.FC<BeatMapReviewProps> = ({ beatMap, isLoading, onChange, onBack, onRegenerate, onApprove }) => {
  const [activeSectionIndex, setActiveSectionIndex] = useState<number | null>(null);
  const [draftSection, setDraftSection] = useState<BeatMapSection | null>(null);

  useEffect(() => {
    if (activeSectionIndex === null) {
      setDraftSection(null);
      return;
    }

    setDraftSection({ ...beatMap[activeSectionIndex] });
  }, [activeSectionIndex, beatMap]);

  const handleSaveSection = () => {
    if (activeSectionIndex === null || !draftSection) {
      return;
    }

    const nextSection = draftSection;
    (Object.keys(nextSection) as Array<keyof BeatMapSection>).forEach((field) => {
      if (field === 'id') {
        return;
      }

      const currentValue = beatMap[activeSectionIndex][field];
      const nextValue = nextSection[field];

      if (currentValue !== nextValue) {
        onChange(activeSectionIndex, field, nextValue);
      }
    });

    setActiveSectionIndex(null);
  };

  const totalRecommendedScenes = beatMap.reduce((sum, section) => sum + section.recommendedSceneCount, 0);

  return (
    <section className="space-y-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Stage_C: Beat Map Review</div>
          <h2 className="text-4xl font-extrabold uppercase tracking-[-0.08em] text-[var(--text)] sm:text-5xl">
            Shape The Song Arc
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
            Treat each section as a directorial chapter. Keep the main page focused on section summaries, then open a floating editor only for the section that needs refinement.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onBack} disabled={isLoading} className="lab-button">
            Back To Bible
          </button>
          <button type="button" onClick={onRegenerate} disabled={isLoading} className="lab-button">
            {isLoading ? 'Regenerating' : 'Regenerate Beat Map'}
          </button>
          <button type="button" onClick={onApprove} disabled={isLoading} className="lab-button lab-button-primary">
            {isLoading ? 'Generating Scenes' : 'Approve & Generate Scenes'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lab-panel p-5">
          <div className="lab-label">Sections</div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-[var(--text)]">{String(beatMap.length).padStart(2, '0')}</div>
          <p className="mt-2 text-sm text-slate-500">Directorial blocks currently planned for the song.</p>
        </div>
        <div className="lab-panel p-5">
          <div className="lab-label">Recommended Scenes</div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-[var(--text)]">{String(totalRecommendedScenes).padStart(2, '0')}</div>
          <p className="mt-2 text-sm text-slate-500">Combined target density before scene-card generation.</p>
        </div>
        <div className="lab-panel p-5">
          <div className="lab-label">Review Mode</div>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Keep edits lightweight here. Fine-grain continuity decisions should mostly happen once scene cards are generated.
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {beatMap.map((section, index) => (
          <article key={section.id} className="lab-panel p-5">
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-[var(--border)] pb-3">
              <div>
                <div className="lab-label">
                  {String(index + 1).padStart(2, '0')} // {section.songPart}
                </div>
                <div className="mt-2 font-mono text-[10px] uppercase tracking-tight text-slate-400">{section.timeRange || 'Time range pending'}</div>
              </div>
              <button type="button" onClick={() => setActiveSectionIndex(index)} disabled={isLoading} className="lab-button px-3 py-2">
                Edit Section
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
                <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Function</div>
                <div className="mt-2 text-sm leading-6 text-slate-700">{section.dramaticFunction || 'No dramatic function set.'}</div>
              </div>
              <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
                <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Energy / Intensity</div>
                <div className="mt-2 text-sm leading-6 text-slate-700">
                  {section.energyLevel || 'No energy note'} / {section.visualIntensity || 'No intensity note'}
                </div>
              </div>
              <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
                <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Scene Count</div>
                <div className="mt-2 text-sm leading-6 text-slate-700">{section.recommendedSceneCount}</div>
              </div>
              <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
                <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Transitions</div>
                <div className="mt-2 text-sm leading-6 text-slate-700">
                  In: {section.transitionIn || 'None'}
                  <br />
                  Out: {section.transitionOut || 'None'}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <p><span className="font-semibold text-[var(--text)]">Lyrics:</span> {section.lyricsRange || 'No lyric range yet.'}</p>
              <p><span className="font-semibold text-[var(--text)]">Continuity Priority:</span> {section.continuityPriority || 'No continuity priority yet.'}</p>
              <p><span className="font-semibold text-[var(--text)]">Allowed Variation:</span> {section.allowedVariation || 'No allowed variation notes yet.'}</p>
            </div>
          </article>
        ))}
      </div>

      {activeSectionIndex !== null && draftSection && (
        <FloatingPanel
          title={draftSection.songPart || `Section ${activeSectionIndex + 1}`}
          eyebrow={`Section_${String(activeSectionIndex + 1).padStart(2, '0')}`}
          description="Edit section-level pacing, continuity priorities, and transition rules here. The main beat-map grid stays clean while you make quick revisions."
          onClose={() => setActiveSectionIndex(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setActiveSectionIndex(null)} className="lab-button">
                Cancel
              </button>
              <button type="button" onClick={handleSaveSection} className="lab-button lab-button-primary">
                Save Section
              </button>
            </div>
          }
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="block">
              <span className="mb-2 block lab-label">Song Part</span>
              <input
                value={draftSection.songPart}
                onChange={(e) => setDraftSection((prev) => (prev ? { ...prev, songPart: e.target.value } : prev))}
                className="lab-input font-mono text-xs"
                disabled={isLoading}
              />
            </label>
            <label className="block">
              <span className="mb-2 block lab-label">Time Range</span>
              <input
                value={draftSection.timeRange}
                onChange={(e) => setDraftSection((prev) => (prev ? { ...prev, timeRange: e.target.value } : prev))}
                className="lab-input font-mono text-xs"
                disabled={isLoading}
              />
            </label>
            <label className="block">
              <span className="mb-2 block lab-label">Recommended Scene Count</span>
              <input
                type="number"
                min={1}
                value={draftSection.recommendedSceneCount}
                onChange={(e) =>
                  setDraftSection((prev) => (prev ? { ...prev, recommendedSceneCount: Number(e.target.value) || 1 } : prev))
                }
                className="lab-input font-mono text-xs"
                disabled={isLoading}
              />
            </label>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {(
              [
                ['lyricsRange', 'Lyrics Range'],
                ['dramaticFunction', 'Dramatic Function'],
                ['energyLevel', 'Energy Level'],
                ['visualIntensity', 'Visual Intensity'],
                ['transitionIn', 'Transition In'],
                ['transitionOut', 'Transition Out'],
                ['continuityPriority', 'Continuity Priority'],
                ['allowedVariation', 'Allowed Variation'],
              ] as Array<[keyof BeatMapSection, string]>
            ).map(([field, label]) => (
              <label key={field} className="block">
                <span className="mb-2 block lab-label">{label}</span>
                <textarea
                  value={String(draftSection[field])}
                  rows={label === 'Dramatic Function' || label === 'Allowed Variation' || label === 'Continuity Priority' ? 3 : 2}
                  onChange={(e) => setDraftSection((prev) => (prev ? { ...prev, [field]: e.target.value } : prev))}
                  className="lab-textarea font-mono text-[12px]"
                  disabled={isLoading}
                />
              </label>
            ))}
          </div>
        </FloatingPanel>
      )}
    </section>
  );
};

export default BeatMapReview;
