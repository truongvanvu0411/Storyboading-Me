import React, { useEffect, useRef, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Scene, StoryboardProject } from '../types';
import FloatingPanel from './FloatingPanel';
import SceneCard from './SceneCard';
import StoryboardPreview from './StoryboardPreview';
import ThemeSwitcher from './ThemeSwitcher';

interface StoryboardProps {
  project: StoryboardProject;
  onUpdateScene: (id: string, field: keyof Scene, value: string) => void;
  onDeleteScene: (id: string) => void;
  onAddScene: () => void;
  onReorderScenes: (scenes: Scene[]) => void;
  onGenerateImage: (id: string) => void;
  onReset: () => void;
  onExport: () => void;
  onRecomputeContinuity: () => void;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
  onPasteStyleReference: (base64Image: string) => void;
  onPasteCharacterReference: (base64Image: string) => void;
  themeColor: string;
  onThemeColorChange: (color: string) => void;
}

const ReferenceUploader: React.FC<{
  onPaste: (base64: string) => void;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = ({ onPaste, title, subtitle, icon }) => {
  const [isPasting, setIsPasting] = useState(false);
  const [error, setError] = useState('');

  const handlePaste = async (event: React.ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    setError('');
    setIsPasting(true);

    const items = event.clipboardData.items;
    let imageFile: File | null = null;

    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        imageFile = item.getAsFile();
        break;
      }
    }

    if (!imageFile) {
      setError('No image found on clipboard. Copy an image first, then paste here.');
      setIsPasting(false);
      window.setTimeout(() => setError(''), 3000);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      onPaste(reader.result as string);
      setIsPasting(false);
    };
    reader.onerror = () => {
      setError('Could not read the pasted image.');
      setIsPasting(false);
    };
    reader.readAsDataURL(imageFile);
  };

  return (
    <div className="lab-panel p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
        <div className="lab-label">{title}</div>
        <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">Paste Buffer</span>
      </div>
      <div
        onPaste={handlePaste}
        tabIndex={0}
        className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center border border-dashed border-[var(--border)] bg-[var(--surface-alt)] px-6 py-10 text-center transition-colors hover:border-[var(--accent)] hover:bg-white focus:border-[var(--accent)] focus:outline-none"
        aria-label={`Paste area for ${title}`}
      >
        <div className="mb-4 text-[var(--accent)]">{icon}</div>
        <h3 className="font-mono text-[11px] font-bold uppercase tracking-tight text-[var(--text)]">{title}</h3>
        <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">{subtitle}</p>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-tight text-slate-400">Click and paste with Ctrl+V</p>
        {isPasting && <p className="mt-4 font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Processing Clipboard</p>}
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
};

const ActiveReferenceCard: React.FC<{
  image: string;
  title: string;
  onClear: () => void;
}> = ({ image, title, onClear }) => (
  <div className="lab-panel p-5">
    <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
      <div className="lab-label">{title}</div>
      <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">Active Asset</span>
    </div>
    <div className="flex flex-col gap-4 lg:flex-row">
      <img src={image} alt={title} className="aspect-video w-full border border-[var(--border)] object-cover lg:w-48" />
      <div className="flex flex-1 flex-col justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-tight text-[var(--text)]">{title}</div>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            This reference is now part of the image generation context. Clear it whenever you want to switch visual direction.
          </p>
        </div>
        <button type="button" onClick={onClear} className="lab-button w-full sm:w-auto">
          Clear Reference
        </button>
      </div>
    </div>
  </div>
);

const ToolbarActionButton: React.FC<{
  label: string;
  icon: React.ReactNode;
  collapsed: boolean;
  onClick: () => void;
  danger?: boolean;
}> = ({ label, icon, collapsed, onClick, danger = false }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group mx-auto flex h-11 items-center overflow-hidden border px-3 transition-all duration-300 ${
      danger ?
        'border-red-200 bg-white text-red-600 hover:bg-red-50'
      : 'border-[var(--border)] bg-white text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--surface-alt)]'
    } ${collapsed ? 'w-11 justify-center gap-0 px-0' : 'w-[190px] justify-start gap-3'}`}
    aria-label={label}
    title={label}
  >
    <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>
    <span
      className={`overflow-hidden whitespace-nowrap font-mono text-[10px] font-bold uppercase tracking-tight transition-all duration-300 ${
        collapsed ? 'max-w-0 opacity-0' : 'max-w-[160px] opacity-100'
      }`}
    >
      {label}
    </span>
  </button>
);

interface SortableSceneCardProps {
  scene: Scene;
  index: number;
  project: StoryboardProject;
  onUpdate: (id: string, field: keyof Scene, value: string) => void;
  onGenerateImage: (id: string) => void;
  onDelete: (id: string) => void;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
}

const SortableSceneCard: React.FC<SortableSceneCardProps> = ({ scene, index, project, ...props }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: scene.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style} className={isDragging ? 'opacity-80' : ''}>
      <SceneCard
        scene={scene}
        sceneNumber={index + 1}
        styleReferenceImage={project.references.styleReferenceImage}
        characterReferenceImage={project.references.characterReferenceImage}
        allScenes={project.scenes}
        dragHandleProps={{ ...attributes, ...listeners }}
        {...props}
      />
    </div>
  );
};

const Storyboard: React.FC<StoryboardProps> = ({
  project,
  onUpdateScene,
  onDeleteScene,
  onAddScene,
  onReorderScenes,
  onGenerateImage,
  onReset,
  onExport,
  onRecomputeContinuity,
  onSetStyleReference,
  onSetCharacterReference,
  onPasteStyleReference,
  onPasteCharacterReference,
  themeColor,
  onThemeColorChange,
}) => {
  const [isThemeSwitcherOpen, setIsThemeSwitcherOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isReferencePanelOpen, setIsReferencePanelOpen] = useState(false);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState(false);
  const { scenes } = project;
  const [shouldScrollToNewest, setShouldScrollToNewest] = useState(false);
  const sceneListEndRef = useRef<HTMLDivElement>(null);
  const previousSceneCountRef = useRef(scenes.length);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = scenes.findIndex((item) => item.id === active.id);
    const newIndex = scenes.findIndex((item) => item.id === over.id);
    onReorderScenes(arrayMove(scenes, oldIndex, newIndex));
  };

  const staleCount = scenes.filter((scene) => scene.continuityStatus === 'stale').length;
  const warningCount = scenes.filter((scene) => scene.continuityStatus === 'warn').length;
  const scenesNeedingReview = staleCount + warningCount;

  useEffect(() => {
    if (shouldScrollToNewest && scenes.length > previousSceneCountRef.current) {
      window.requestAnimationFrame(() => {
        sceneListEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      setShouldScrollToNewest(false);
    }

    previousSceneCountRef.current = scenes.length;
  }, [scenes.length, shouldScrollToNewest]);

  const handleAddSceneAndScroll = () => {
    setShouldScrollToNewest(true);
    onAddScene();
  };

  return (
    <section className="space-y-8">
      <div data-testid="storyboard-action-rail" className="pointer-events-none fixed right-4 top-[180px] z-40 2xl:right-8">
        <div className="pointer-events-auto">
          <div className="lab-panel overflow-hidden bg-white/96 shadow-[0_14px_34px_rgba(15,23,42,0.12)] backdrop-blur transition-all duration-300">
            <div className="flex flex-col items-center gap-2 p-2">
              <div className={`flex w-full ${isToolbarCollapsed ? 'justify-center' : 'justify-start'}`}>
                <button
                  type="button"
                  onClick={() => setIsToolbarCollapsed((prev) => !prev)}
                  className="flex h-11 w-11 items-center justify-center border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:bg-white"
                  aria-label={isToolbarCollapsed ? 'Expand toolbar' : 'Collapse toolbar'}
                  title={isToolbarCollapsed ? 'Expand toolbar' : 'Collapse toolbar'}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-5 w-5 transition-transform duration-300 ${isToolbarCollapsed ? '-rotate-90' : 'rotate-90'}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>

              <div className="flex flex-col items-center gap-2">
                <ToolbarActionButton
                  label="Preview Board"
                  collapsed={isToolbarCollapsed}
                  onClick={() => setIsPreviewOpen(true)}
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M8 10h8M8 14h5" />
                    </svg>
                  }
                />
                <ToolbarActionButton
                  label="References"
                  collapsed={isToolbarCollapsed}
                  onClick={() => setIsReferencePanelOpen(true)}
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M5 19V5h14v14z" />
                      <path d="M9 9h6M9 13h6M9 17h4" />
                    </svg>
                  }
                />
                <ToolbarActionButton
                  label="Add Scene"
                  collapsed={isToolbarCollapsed}
                  onClick={handleAddSceneAndScroll}
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  }
                />
                <ToolbarActionButton
                  label="Export Project"
                  collapsed={isToolbarCollapsed}
                  onClick={onExport}
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 3v12" />
                      <path d="M8 11l4 4 4-4" />
                      <path d="M4 19h16" />
                    </svg>
                  }
                />
                <ToolbarActionButton
                  label="Recompute"
                  collapsed={isToolbarCollapsed}
                  onClick={onRecomputeContinuity}
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                      <path d="M20 4v6h-6" />
                    </svg>
                  }
                />
                <div className="relative">
                  <ToolbarActionButton
                    label="Accent Color"
                    collapsed={isToolbarCollapsed}
                    onClick={() => setIsThemeSwitcherOpen((prev) => !prev)}
                    icon={
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M12 3l4 4-7 7-4 1 1-4 7-7z" />
                        <path d="M14 5l5 5" />
                      </svg>
                    }
                  />
                  {isThemeSwitcherOpen && (
                    <ThemeSwitcher
                      currentColor={themeColor}
                      onChange={onThemeColorChange}
                      onReset={() => onThemeColorChange('#0052FF')}
                      onClose={() => setIsThemeSwitcherOpen(false)}
                    />
                  )}
                </div>
                <ToolbarActionButton
                  label="Start Over"
                  collapsed={isToolbarCollapsed}
                  onClick={onReset}
                  danger
                  icon={
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lab-panel px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="lab-label">Storyboard Summary</div>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {scenes.length} scene(s) total. {scenesNeedingReview} item(s) need review.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {staleCount > 0 && <span className="border border-red-200 bg-red-50 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-tight text-red-700">{staleCount} stale</span>}
            {warningCount > 0 && <span className="border border-amber-200 bg-amber-50 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-tight text-amber-700">{warningCount} warnings</span>}
            {scenesNeedingReview === 0 && <span className="border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-tight text-emerald-700">Sequence clean</span>}
          </div>
        </div>
      </div>

      <section>
        <div className="section-rule">
          <div className="lab-label text-sm">Storyboard Matrix</div>
          <span className="font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Editable Scene Panels</span>
        </div>

        {scenes.length === 0 ? (
          <div className="lab-panel p-10 text-center">
            <div className="font-mono text-xs uppercase tracking-tight text-slate-400">No storyboard data loaded</div>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-600">
              Add a scene manually or regenerate from the beat map if you want the system to repopulate the sequence.
            </p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={scenes.map((s) => s.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
                {scenes.map((scene, index) => (
                  <SortableSceneCard
                    key={scene.id}
                    scene={scene}
                    index={index}
                    project={project}
                    onUpdate={onUpdateScene}
                    onGenerateImage={onGenerateImage}
                    onDelete={onDeleteScene}
                    onSetStyleReference={onSetStyleReference}
                    onSetCharacterReference={onSetCharacterReference}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
        <div ref={sceneListEndRef} />
      </section>

      {isPreviewOpen && <StoryboardPreview project={project} onClose={() => setIsPreviewOpen(false)} />}
      {isReferencePanelOpen && (
        <FloatingPanel
          title="Reference Inputs"
          eyebrow="Scene Rendering Context"
          description="Update global style and character references without leaving the storyboard canvas."
          onClose={() => setIsReferencePanelOpen(false)}
          widthClassName="max-w-6xl"
        >
          <div className="grid gap-6 xl:grid-cols-2">
            {project.references.styleReferenceImage ? (
              <ActiveReferenceCard image={project.references.styleReferenceImage} title="Style Reference" onClear={() => onSetStyleReference(project.references.styleReferenceImage!)} />
            ) : (
              <ReferenceUploader
                onPaste={onPasteStyleReference}
                title="Style Reference"
                subtitle="Paste a style frame here to guide texture, palette, lens language, and overall artistic treatment."
                icon={
                  <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M4 20h16M6 16l4-4 3 3 5-7" />
                    <path d="M5 4h14v12H5z" />
                  </svg>
                }
              />
            )}

            {project.references.characterReferenceImage ? (
              <ActiveReferenceCard image={project.references.characterReferenceImage} title="Character Reference" onClear={() => onSetCharacterReference(project.references.characterReferenceImage!)} />
            ) : (
              <ReferenceUploader
                onPaste={onPasteCharacterReference}
                title="Character Reference"
                subtitle="Paste a character frame here to preserve facial features, styling, and continuity between scenes."
                icon={
                  <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20a8 8 0 0 1 16 0" />
                  </svg>
                }
              />
            )}
          </div>
        </FloatingPanel>
      )}
    </section>
  );
};

export default Storyboard;
