import React from 'react';
import FloatingPanel from './FloatingPanel';
import { Scene, StoryboardProject } from '../types';

interface StoryboardPreviewProps {
  project: StoryboardProject;
  onClose: () => void;
}

const displayText = (value: string | null | undefined, fallback: string) => {
  const normalized = value?.trim();
  return normalized ? normalized : fallback;
};

const buildQuickSetup = (scene: Scene): string[] => {
  const shot = [scene.shotType, scene.framing].map((item) => item?.trim()).filter(Boolean).join(' / ');
  const environment = [scene.setting, scene.lighting].map((item) => item?.trim()).filter(Boolean).join(' / ');
  const movement = [scene.lensFeel, scene.cameraMovement].map((item) => item?.trim()).filter(Boolean).join(' / ');

  return [
    shot || 'Shot setup pending',
    environment || 'Setting and lighting pending',
    movement || 'Lens and movement pending',
  ];
};

const continuityClasses = {
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warn: 'border-amber-200 bg-amber-50 text-amber-700',
  stale: 'border-red-200 bg-red-50 text-red-700',
} as const;

const OverviewChip: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-[var(--border)] bg-white px-4 py-3">
    <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">{label}</div>
    <div className="mt-2 text-sm leading-6 text-slate-700">{value}</div>
  </div>
);

const SceneSheetCard: React.FC<{ scene: Scene; index: number }> = ({ scene, index }) => {
  const quickSetup = buildQuickSetup(scene);
  const continuityClass = continuityClasses[scene.continuityStatus];

  return (
    <article className="overflow-hidden border border-slate-300 bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-300 px-3 py-2">
        <div className="font-mono text-[12px] font-bold text-slate-700">{index + 1}</div>
        <div className="min-w-0 flex-1 truncate text-right font-mono text-[10px] uppercase tracking-tight text-slate-400">
          {scene.timecode || 'Timing TBD'}
        </div>
      </div>

      {scene.imageUrl ? (
        <img src={scene.imageUrl} alt={scene.description || scene.part} className="aspect-[16/10] w-full border-b border-slate-300 object-cover" />
      ) : (
        <div className="flex aspect-[16/10] items-center justify-center border-b border-slate-300 bg-[linear-gradient(135deg,#f8fafc,#eef2f7)] px-4 text-center">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">No Frame</div>
            <p className="mt-2 text-xs leading-5 text-slate-500">Render image to complete this storyboard panel.</p>
          </div>
        </div>
      )}

      <div className="space-y-3 px-3 py-3">
        <div className="text-[13px] font-bold uppercase tracking-[-0.03em] text-[var(--text)]">{scene.part || `Scene ${index + 1}`}</div>
        <p className="text-sm leading-6 text-slate-700">{displayText(scene.description, 'Description pending.')}</p>

        <div className="space-y-2 text-[12px] leading-5 text-slate-600">
          {quickSetup.map((line, lineIndex) => (
            <div key={`${scene.id}-setup-${lineIndex}`}>{line}</div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 text-[12px] leading-5 text-slate-500">
            {displayText(scene.transitionIn && scene.transitionOut ? `${scene.transitionIn} -> ${scene.transitionOut}` : scene.transitionIn || scene.transitionOut, 'Transition pending.')}
          </div>
          <span className={`shrink-0 border px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-tight ${continuityClass}`}>
            {scene.continuityStatus}
          </span>
        </div>
      </div>
    </article>
  );
};

const StoryboardPreview: React.FC<StoryboardPreviewProps> = ({ project, onClose }) => {
  const projectTitle = displayText(project.metadata.projectName, displayText(project.intake.concept, 'Storyboard Preview'));
  const renderedFrames = project.scenes.filter((scene) => scene.imageUrl).length;
  const lightingDoctrine = displayText(project.visualBible.lightingDoctrine, 'Lighting doctrine pending.');
  const cameraDoctrine = displayText(project.visualBible.cameraDoctrine, 'Camera doctrine pending.');
  const visualThesis = displayText(project.visualBible.visualThesis, displayText(project.intake.concept, 'Visual thesis pending.'));

  return (
    <FloatingPanel
      title={projectTitle}
      eyebrow="Storyboard Preview"
      description="Quick contact-sheet view for directors and crew. Each panel keeps only the frame, scene note, and essential setup cues."
      onClose={onClose}
      widthClassName="max-w-[1700px]"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">
            {project.scenes.length} scene(s) • {renderedFrames} rendered frame(s)
          </div>
          <button type="button" onClick={onClose} className="lab-button lab-button-primary">
            Close Preview
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-3 lg:grid-cols-4">
          <OverviewChip label="Visual Thesis" value={visualThesis} />
          <OverviewChip label="Lighting" value={lightingDoctrine} />
          <OverviewChip label="Camera" value={cameraDoctrine} />
          <OverviewChip
            label="References"
            value={`${project.references.styleReferenceImage ? 'Style ref active' : 'No style ref'} / ${project.references.characterReferenceImage ? 'Character ref active' : 'No character ref'}`}
          />
        </div>

        {project.scenes.length === 0 ? (
          <div className="border border-[var(--border)] bg-white px-6 py-10 text-center">
            <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">No storyboard data loaded</div>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">Generate or add scenes first, then reopen preview to see the storyboard contact sheet.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {project.scenes.map((scene, index) => (
              <SceneSheetCard key={scene.id} scene={scene} index={index} />
            ))}
          </div>
        )}
      </div>
    </FloatingPanel>
  );
};

export default StoryboardPreview;
