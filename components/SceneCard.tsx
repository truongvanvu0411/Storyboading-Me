import React, { useEffect, useState } from 'react';
import { Scene } from '../types';
import MentionTextarea from './MentionTextarea';
import FloatingPanel from './FloatingPanel';

interface SceneCardProps {
  scene: Scene;
  sceneNumber: number;
  onUpdate: (id: string, field: keyof Scene, value: string) => void;
  onGenerateImage: (id: string) => void;
  onDelete: (id: string) => void;
  styleReferenceImage: string | null;
  characterReferenceImage: string | null;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
  allScenes?: Scene[];
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
}

const editableAdvancedFields: Array<keyof Scene> = [
  'shotType',
  'lensFeel',
  'framing',
  'cameraAngle',
  'cameraMovement',
  'lighting',
  'setting',
  'assets',
  'lyrics',
  'continuityHold',
  'changeBeat',
];

const LoadingSkeleton: React.FC = () => (
  <div className="flex aspect-video w-full items-center justify-center border-b border-[var(--border)] bg-[var(--surface-alt)]">
    <div className="space-y-3 text-center">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
      <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">Rendering Frame</div>
    </div>
  </div>
);

const FieldBlock: React.FC<{
  label: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, children }) => (
  <div className="space-y-2">
    <div className="lab-label">{label}</div>
    {children}
  </div>
);

const SummaryBlock: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-[var(--border)] bg-[var(--surface-alt)] p-3">
    <div className="lab-label">{label}</div>
    <div className="mt-2 text-sm leading-6 text-slate-600">{value || 'No note yet.'}</div>
  </div>
);

const EditableField: React.FC<{
  field: keyof Scene;
  value: string;
  rows?: number;
  onUpdate: (field: keyof Scene, value: string) => void;
}> = ({ field, value, rows = 2, onUpdate }) => {
  const [localValue, setLocalValue] = useState(value || '');

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  return (
    <textarea
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={() => localValue !== value && onUpdate(field, localValue)}
      rows={rows}
      className="lab-textarea font-mono text-[12px]"
    />
  );
};

const EditableInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  className?: string;
}> = ({ value, onChange, className = '' }) => {
  const [localValue, setLocalValue] = useState(value || '');

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  return (
    <input
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      onBlur={() => localValue !== value && onChange(localValue)}
      className={`lab-input font-mono text-[12px] ${className}`}
    />
  );
};

const statusClasses = {
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warn: 'border-amber-200 bg-amber-50 text-amber-700',
  stale: 'border-red-200 bg-red-50 text-red-700',
} as const;

const SceneCard: React.FC<SceneCardProps> = ({
  scene,
  sceneNumber,
  onUpdate,
  onGenerateImage,
  onDelete,
  styleReferenceImage,
  characterReferenceImage,
  onSetStyleReference,
  onSetCharacterReference,
  allScenes = [],
  dragHandleProps,
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [draftAdvanced, setDraftAdvanced] = useState<Scene>(scene);

  useEffect(() => {
    if (isAdvancedOpen) {
      setDraftAdvanced(scene);
    }
  }, [isAdvancedOpen, scene]);

  const handleInputChange = (field: keyof Scene, value: string) => {
    onUpdate(scene.id, field, value);
  };

  const handleSaveAdvanced = () => {
    editableAdvancedFields.forEach((field) => {
      if (draftAdvanced[field] !== scene[field]) {
        onUpdate(scene.id, field, draftAdvanced[field] as string);
      }
    });

    setIsAdvancedOpen(false);
  };

  const isStyleReference = scene.imageUrl && scene.imageUrl === styleReferenceImage;
  const isCharacterReference = scene.imageUrl && scene.imageUrl === characterReferenceImage;
  const statusClass = statusClasses[scene.continuityStatus] || statusClasses.ok;
  const softGateMessage =
    scene.continuityStatus === 'stale' ? 'Continuity review is stale. You can still render, but the prompt may use outdated sequence logic.'
    : scene.continuityStatus === 'warn' ? 'This scene has continuity warnings. Rendering is still available, but review the transition logic first.'
    : null;

  const inheritanceLines = scene.continuityPayload?.previousSceneId ?
    [
      scene.continuityPayload.sameLocation ? 'Location family carries forward.' : 'Location changes from the previous scene.',
      scene.continuityPayload.sameLightingFamily ? 'Lighting family stays aligned.' : 'Lighting family shifts.',
      scene.continuityPayload.sameLensFamily ? 'Lens family stays aligned.' : 'Lens family shifts.',
      scene.continuityPayload.sameCharacterState ? 'Character state is continuous.' : 'Character state shifts.',
    ]
    : ['Opening scene anchor. The sequence logic starts here.'];

  return (
    <article className="lab-panel overflow-hidden transition-transform duration-200 hover:-translate-y-1">
      <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">
              Scene_{String(sceneNumber).padStart(2, '0')}
            </div>
            <span className={`border px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight ${statusClass}`}>
              {scene.continuityStatus}
            </span>
            <span className="border border-[var(--border)] bg-white px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight text-slate-500">
              Risk {scene.continuityRisk}
            </span>
          </div>
          <EditableInput value={scene.part} onChange={(value) => handleInputChange('part', value)} className="border-none bg-white px-3 py-2 text-sm font-bold uppercase tracking-tight" />
        </div>

        <div className="flex items-start gap-2">
          <EditableInput value={scene.timecode} onChange={(value) => handleInputChange('timecode', value)} className="w-28 border-none bg-white px-3 py-2 text-right text-[11px]" />
          <button
            type="button"
            {...dragHandleProps}
            className="lab-button h-[42px] w-[42px] px-0"
            aria-label={`Reorder scene ${sceneNumber}`}
            title="Drag to reorder"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative">
        {scene.isGeneratingImage ? (
          <LoadingSkeleton />
        ) : scene.imageUrl ? (
          <img src={scene.imageUrl} alt={scene.description} className="aspect-video w-full border-b border-[var(--border)] object-cover grayscale transition-all duration-300 hover:grayscale-0" />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center border-b border-[var(--border)] bg-[var(--surface-alt)]">
            <div className="text-center">
              <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">No Frame Rendered</div>
              <p className="mt-2 text-sm text-slate-500">Generate an image to populate this scene panel.</p>
            </div>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {isStyleReference && (
            <span className="border border-amber-300 bg-amber-100 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight text-amber-700">
              Style Ref
            </span>
          )}
          {isCharacterReference && (
            <span className="border border-sky-300 bg-sky-100 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight text-sky-700">
              Character Ref
            </span>
          )}
        </div>
      </div>

      <div className="space-y-5 p-4">
        {(scene.continuityWarnings.length > 0 || scene.continuityStatus === 'stale') && (
          <div className={`border px-3 py-3 text-sm ${statusClass}`}>
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight">Continuity Notes</div>
            <ul className="space-y-1">
              {scene.continuityWarnings.map((warning, index) => (
                <li key={`${scene.id}-warning-${index}`}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <FieldBlock label="Narrative Purpose">
            <EditableField field="narrativePurpose" value={scene.narrativePurpose} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
          <FieldBlock label="Scene Goal">
            <EditableField field="sceneGoal" value={scene.sceneGoal} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <FieldBlock label="Emotion">
            <EditableField field="emotion" value={scene.emotion} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
          <FieldBlock label="Character Expression">
            <EditableField field="characterExpression" value={scene.characterExpression} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
        </div>

        <FieldBlock label="Description // Narrative Beat">
          <MentionTextarea
            value={scene.description}
            onChange={(value) => handleInputChange('description', value)}
            scenes={allScenes}
            rows={4}
          />
          <p className="text-xs leading-5 text-slate-400">
            Manual continuity override remains available via <span className="font-mono">@Scene N</span> inside the description.
          </p>
        </FieldBlock>

        <div className="grid gap-4 md:grid-cols-2">
          <FieldBlock label="Transition In">
            <EditableField field="transitionIn" value={scene.transitionIn} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
          <FieldBlock label="Transition Out">
            <EditableField field="transitionOut" value={scene.transitionOut} rows={2} onUpdate={handleInputChange} />
          </FieldBlock>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <SummaryBlock label="Continuity Hold" value={scene.continuityHold} />
          <SummaryBlock label="Change Beat" value={scene.changeBeat} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-[var(--border)] bg-[var(--surface-alt)] p-3">
            <div className="lab-label">Inherited From Previous Scene</div>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {inheritanceLines.map((line, index) => (
                <li key={`${scene.id}-inheritance-${index}`}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="border border-[var(--border)] bg-[var(--surface-alt)] p-3">
            <div className="lab-label">Continuity Payload</div>
            <div className="mt-2 text-sm text-slate-600">
              <div><span className="font-semibold text-[var(--text)]">Must retain:</span> {scene.mustRetain.join(', ') || 'No explicit locks yet.'}</div>
              <div className="mt-2"><span className="font-semibold text-[var(--text)]">May change:</span> {scene.mayChange.join(', ') || 'No explicit variation notes yet.'}</div>
            </div>
          </div>
        </div>

        <button type="button" onClick={() => setIsAdvancedOpen(true)} className="lab-button w-full">
          Advanced Directorial Details
        </button>

        {softGateMessage && (
          <div className={`border px-3 py-3 text-sm ${statusClass}`}>
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight">Soft Gate</div>
            <p>{softGateMessage}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
        <button type="button" onClick={() => onGenerateImage(scene.id)} disabled={scene.isGeneratingImage} className="lab-button lab-button-primary min-h-[52px] w-full border-0">
          {scene.imageUrl ? 'Regenerate' : 'Generate'}
        </button>

        <button
          type="button"
          onClick={() => scene.imageUrl && onSetStyleReference(scene.imageUrl)}
          disabled={!scene.imageUrl}
          className={`lab-button min-h-[52px] w-full border-0 ${isStyleReference ? 'bg-amber-100 text-amber-700 hover:bg-amber-100' : ''}`}
        >
          Style Ref
        </button>

        <button
          type="button"
          onClick={() => scene.imageUrl && onSetCharacterReference(scene.imageUrl)}
          disabled={!scene.imageUrl}
          className={`lab-button min-h-[52px] w-full border-0 ${isCharacterReference ? 'bg-sky-100 text-sky-700 hover:bg-sky-100' : ''}`}
        >
          Character Ref
        </button>

        <button type="button" onClick={() => onDelete(scene.id)} className="lab-button min-h-[52px] w-full border-0 text-red-600 hover:bg-red-50">
          Delete
        </button>
      </div>

      {isAdvancedOpen && (
        <FloatingPanel
          title={`Scene ${sceneNumber} Advanced Directorial Details`}
          eyebrow={`Scene_${String(sceneNumber).padStart(2, '0')}`}
          description="Use this panel for shot grammar, environment control, and detailed continuity instructions without expanding the main storyboard grid."
          onClose={() => setIsAdvancedOpen(false)}
          footer={
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setIsAdvancedOpen(false)} className="lab-button">
                Cancel
              </button>
              <button type="button" onClick={handleSaveAdvanced} className="lab-button lab-button-primary">
                Save Details
              </button>
            </div>
          }
          widthClassName="max-w-5xl"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FieldBlock label="Shot Type">
              <textarea
                value={draftAdvanced.shotType}
                rows={2}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, shotType: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
            <FieldBlock label="Lens Feel">
              <textarea
                value={draftAdvanced.lensFeel}
                rows={2}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, lensFeel: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FieldBlock label="Framing">
              <textarea
                value={draftAdvanced.framing}
                rows={2}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, framing: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
            <FieldBlock label="Camera Angle">
              <textarea
                value={draftAdvanced.cameraAngle}
                rows={2}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, cameraAngle: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FieldBlock label="Camera Movement">
              <textarea
                value={draftAdvanced.cameraMovement}
                rows={3}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, cameraMovement: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
            <FieldBlock label="Lighting">
              <textarea
                value={draftAdvanced.lighting}
                rows={3}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, lighting: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FieldBlock label="Setting / Environment">
              <textarea
                value={draftAdvanced.setting}
                rows={3}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, setting: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
            <FieldBlock label="Assets / Props">
              <textarea
                value={draftAdvanced.assets}
                rows={3}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, assets: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FieldBlock label="Continuity Hold">
              <textarea
                value={draftAdvanced.continuityHold}
                rows={4}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, continuityHold: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
            <FieldBlock label="Change Beat">
              <textarea
                value={draftAdvanced.changeBeat}
                rows={4}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, changeBeat: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>

          <div className="mt-4">
            <FieldBlock label="Lyrics / Timing Anchor">
              <textarea
                value={draftAdvanced.lyrics}
                rows={3}
                onChange={(e) => setDraftAdvanced((prev) => ({ ...prev, lyrics: e.target.value }))}
                className="lab-textarea font-mono text-[12px]"
              />
            </FieldBlock>
          </div>
        </FloatingPanel>
      )}
    </article>
  );
};

export default SceneCard;
