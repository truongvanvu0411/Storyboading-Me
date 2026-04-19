import React, { useRef, useState } from 'react';
import { ContinuityMode, CreativeIntake, CreativeMode, SceneDensity, StylizationLevel } from '../types';
import { DEFAULT_INTAKE } from '../utils/storyboardProject';
import FloatingPanel from './FloatingPanel';

interface ProjectSetupProps {
  intake: CreativeIntake;
  audioFile: File | null;
  onGenerate: () => void;
  onImport: (file: File) => void;
  onResetDraft: () => void;
  onIntakeChange: <K extends keyof CreativeIntake>(field: K, value: CreativeIntake[K]) => void;
  onAudioFileChange: (file: File | null) => void;
  isLoading: boolean;
}

const SetupPanel: React.FC<{
  label: string;
  code: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, code, children, className = '' }) => (
  <div className={`lab-panel p-5 sm:p-6 ${className}`}>
    <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
      <label className="lab-label">{label}</label>
      <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">{code}</span>
    </div>
    {children}
  </div>
);

const ArchiveCard: React.FC<{
  index: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ index, title, description, action }) => (
  <div className="lab-panel overflow-hidden">
    <div className="aspect-video border-b border-[var(--border)] bg-[var(--surface-alt)] p-5">
      <div className="mb-3 inline-flex border border-[var(--accent)] bg-[var(--accent)] px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight text-white">
        {index}
      </div>
      <div className="max-w-xs font-mono text-xs uppercase tracking-tight text-[var(--text)]">{title}</div>
    </div>
    <div className="space-y-4 p-5">
      <p className="text-sm leading-6 text-slate-600">{description}</p>
      {action}
    </div>
  </div>
);

const SettingBadge: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
    <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">{label}</div>
    <div className="mt-2 text-sm font-semibold text-[var(--text)]">{value}</div>
  </div>
);

const selectClass = 'lab-input font-mono text-xs';

const ProjectSetup: React.FC<ProjectSetupProps> = ({
  intake,
  audioFile,
  onGenerate,
  onImport,
  onResetDraft,
  onIntakeChange,
  onAudioFileChange,
  isLoading,
}) => {
  const [error, setError] = useState('');
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intake.lyrics.trim() || !intake.concept.trim()) {
      setError('Please fill in both lyrics and the overall concept.');
      return;
    }

    setError('');
    onGenerate();
  };

  const handleAudioFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (file) {
      onAudioFileChange(file);
    }
    event.target.value = '';
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImport(file);
      setIsControlsOpen(false);
    }
    event.target.value = '';
  };

  const handleResetInputs = () => {
    onResetDraft();
    setError('');
  };

  return (
    <section className="space-y-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Stage_A: Creative Intake</div>
          <h2 className="text-4xl font-extrabold uppercase tracking-[-0.08em] text-[var(--text)] sm:text-5xl">
            Build The Directorial Brief
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
            This step captures the creative brief that drives the rest of the workflow. Core storytelling inputs stay on the main canvas, while advanced settings and archive actions live in a floating panel for faster iteration.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleResetInputs} disabled={isLoading} className="lab-button">
            Reset Inputs
          </button>
          <button type="button" onClick={() => setIsControlsOpen(true)} disabled={isLoading} className="lab-button">
            Advanced Controls
          </button>
          <button type="submit" form="project-setup-form" disabled={isLoading} className="lab-button lab-button-primary">
            {isLoading ? 'Processing Intake' : 'Generate Visual Bible'}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M5 12h14M13 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.8fr)]">
        <form id="project-setup-form" onSubmit={handleSubmit} className="space-y-1">
          <div className="grid grid-cols-12 gap-1 bg-[var(--border)]">
            <SetupPanel label="01 // Song Lyrics" code="DATA_INPUT_FIELD" className="col-span-12 xl:col-span-4">
              <textarea
                rows={16}
                className="lab-textarea min-h-[360px] font-mono text-[13px]"
                placeholder="INSERT LYRICAL DATA HERE..."
                value={intake.lyrics}
                onChange={(e) => onIntakeChange('lyrics', e.target.value)}
                disabled={isLoading}
              />
            </SetupPanel>

            <SetupPanel label="02 // Concept / Vibe" code="METADATA_ARRAY" className="col-span-12 xl:col-span-4">
              <textarea
                rows={16}
                className="lab-textarea min-h-[360px] font-mono text-[13px]"
                placeholder="DEFINE VISUAL PARAMETERS, LIGHTING, MOOD..."
                value={intake.concept}
                onChange={(e) => onIntakeChange('concept', e.target.value)}
                disabled={isLoading}
              />
            </SetupPanel>

            <SetupPanel label="03 // Story Idea / Plot" code="LOGIC_STRUCTURE" className="col-span-12 xl:col-span-4">
              <textarea
                rows={16}
                className="lab-textarea min-h-[360px] font-mono text-[13px]"
                placeholder="SEQUENCE EVENTS, NARRATIVE BEATS, CHARACTER ARC..."
                value={intake.storyIdea}
                onChange={(e) => onIntakeChange('storyIdea', e.target.value)}
                disabled={isLoading}
              />
            </SetupPanel>
          </div>

          {error && (
            <div className="lab-panel border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              <div className="mb-1 font-mono text-[10px] font-bold uppercase tracking-tight">Validation Warning</div>
              {error}
            </div>
          )}
        </form>

        <aside className="space-y-6">
          <div className="lab-panel p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <div className="lab-label">Project Snapshot</div>
              <button type="button" onClick={() => setIsControlsOpen(true)} className="font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">
                Edit
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <SettingBadge label="Locale" value={intake.language || DEFAULT_INTAKE.language} />
              <SettingBadge label="Creative Mode" value={intake.creativeMode} />
              <SettingBadge label="Continuity Mode" value={intake.continuityMode} />
              <SettingBadge label="Scene Density" value={intake.sceneDensity} />
              <SettingBadge label="Stylization" value={intake.stylization} />
              <SettingBadge label="Audio Context" value={audioFile ? audioFile.name : 'No audio linked'} />
            </div>
          </div>

          <div className="lab-panel p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
              <div className="lab-label">Song Analysis</div>
              <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">Source Track</span>
            </div>

            <input
              type="file"
              ref={audioInputRef}
              onChange={handleAudioFileChange}
              className="hidden"
              accept="audio/mpeg,audio/wav,audio/ogg,audio/flac"
              disabled={isLoading}
            />

            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              disabled={isLoading}
              className="flex min-h-[240px] w-full flex-col items-center justify-center border border-dashed border-[var(--border)] bg-[var(--surface-alt)] px-6 py-10 text-center transition-colors hover:border-[var(--accent)] hover:bg-white"
            >
              <svg viewBox="0 0 24 24" className="mb-4 h-10 w-10 text-[var(--accent)]" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3v12M8 7l4-4 4 4M4 17h16v4H4z" />
              </svg>
              <div className="font-mono text-[11px] font-bold uppercase tracking-tight text-slate-600">
                {audioFile ? 'Source Linked' : 'Upload Source (MP3/WAV)'}
              </div>
              <div className="mt-2 text-sm text-slate-500">
                {audioFile ? audioFile.name : 'Attach optional audio so Gemini can infer pace, rise, and release.'}
              </div>
            </button>

            {audioFile && (
              <button type="button" onClick={() => onAudioFileChange(null)} className="mt-3 font-mono text-[10px] uppercase tracking-tight text-red-600">
                Remove Source
              </button>
            )}
          </div>
        </aside>
      </div>

      <section>
        <div className="section-rule">
          <div>
            <div className="lab-label text-sm">Session History / Archive</div>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Operational Notes</span>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <ArchiveCard
            index="PROJECT_01"
            title="Import Existing Session"
            description="Open legacy scene exports or new-format directorial projects without manual migration steps."
            action={
              <button type="button" onClick={() => setIsControlsOpen(true)} disabled={isLoading} className="lab-button">
                Load Archive
              </button>
            }
          />
          <ArchiveCard
            index="PROJECT_02"
            title="Review Before Generation"
            description="The stepper keeps your input saved as you move between Intake, Visual Bible, Beat Map, and Storyboard."
          />
          <ArchiveCard
            index="PROJECT_03"
            title="Continuity Defaults"
            description="Balanced continuity is the default: style is preserved by default, and disruption must be motivated by a scene change beat."
          />
        </div>
      </section>

      {isControlsOpen && (
        <FloatingPanel
          title="Intake Controls"
          eyebrow="Floating Controls"
          description="Adjust directorial defaults, change output locale, or import an existing project archive without leaving the intake screen."
          onClose={() => setIsControlsOpen(false)}
          footer={
            <div className="flex flex-wrap justify-between gap-3">
              <button type="button" onClick={handleResetInputs} className="lab-button">
                Reset Draft
              </button>
              <button type="button" onClick={() => setIsControlsOpen(false)} className="lab-button lab-button-primary">
                Apply & Return
              </button>
            </div>
          }
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block lab-label">Output Locale</span>
                <select value={intake.language} onChange={(e) => onIntakeChange('language', e.target.value)} className={selectClass} disabled={isLoading}>
                  <option value="Vietnamese">VI-VN // VIETNAMESE</option>
                  <option value="English">EN-US // ENGLISH</option>
                  <option value="Japanese">JP-JP // JAPANESE</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Creative Mode</span>
                <select
                  value={intake.creativeMode}
                  onChange={(e) => onIntakeChange('creativeMode', e.target.value as CreativeMode)}
                  className={selectClass}
                  disabled={isLoading}
                >
                  <option value="Narrative">Narrative</option>
                  <option value="Performance">Performance</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Abstract">Abstract</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Continuity Mode</span>
                <select
                  value={intake.continuityMode}
                  onChange={(e) => onIntakeChange('continuityMode', e.target.value as ContinuityMode)}
                  className={selectClass}
                  disabled={isLoading}
                >
                  <option value="Strict Continuity">Strict Continuity</option>
                  <option value="Balanced Continuity">Balanced Continuity</option>
                  <option value="Expressive Variation">Expressive Variation</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Scene Density</span>
                <select
                  value={intake.sceneDensity}
                  onChange={(e) => onIntakeChange('sceneDensity', e.target.value as SceneDensity)}
                  className={selectClass}
                  disabled={isLoading}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-2 block lab-label">Stylization</span>
                <select
                  value={intake.stylization}
                  onChange={(e) => onIntakeChange('stylization', e.target.value as StylizationLevel)}
                  className={selectClass}
                  disabled={isLoading}
                >
                  <option value="Realistic">Realistic</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Stylized">Stylized</option>
                </select>
              </label>
            </div>

            <div className="lab-panel-muted p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
                <div className="lab-label">Project Archive</div>
                <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">ZIP Import</span>
              </div>

              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".zip" disabled={isLoading} />

              <p className="text-sm leading-6 text-slate-600">
                Import a legacy or new-format project archive directly from this panel. The current screen stays in place while the session hydrates in the background.
              </p>

              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="lab-button mt-5 w-full">
                Import Project
              </button>
            </div>
          </div>
        </FloatingPanel>
      )}
    </section>
  );
};

export default ProjectSetup;
