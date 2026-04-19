import React, { useMemo, useState } from 'react';
import {
  auditContinuity,
  generateBeatMap,
  generateSceneCards,
  generateSceneImage,
  generateVisualBible,
  normalizeCreativeIntake,
} from './services/geminiService';
import { applyTheme } from './utils/colorUtils';
import ProjectSetup from './components/ProjectSetup';
import Storyboard from './components/Storyboard';
import VisualBibleReview from './components/VisualBibleReview';
import BeatMapReview from './components/BeatMapReview';
import WorkflowStepper, { WorkflowStep } from './components/WorkflowStepper';
import ProjectSavePanel from './components/ProjectSavePanel';
import ProjectLibraryPage from './components/ProjectLibraryPage';
import { BeatMapSection, CreativeIntake, ProjectLibraryConnection, SavedProjectDocument, SavedProjectSummary, Scene, StoryboardProject, VisualBible, WorkflowStage } from './types';
import {
  PROJECT_FORMAT_VERSION,
  createEmptyProject,
  createSceneDraft,
  getManualReferenceSceneIndex,
  isContinuityImpactField,
  markContinuityStale,
} from './utils/storyboardProject';
import { exportProjectArchive, importProjectArchive } from './utils/projectArchive';
import {
  connectProjectLibraryRoot,
  deleteSavedProject,
  deriveProjectName,
  getProjectLibraryConnection,
  listSavedProjects,
  loadSavedProject,
  renameSavedProject,
  saveProjectDocumentToFolder,
  saveProjectToLibrary,
  supportsProjectFolderExport,
  toggleSavedProjectFavorite,
} from './utils/projectLibrary';

const stageLabels: Record<WorkflowStage, string> = {
  intake: 'Creative Intake',
  visualBible: 'Visual Bible',
  beatMap: 'Beat Map',
  storyboard: 'Storyboard Workspace',
};

const truncate = (value: string, fallback: string, maxLength = 110) => {
  if (!value.trim()) {
    return fallback;
  }

  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
};

function App() {
  const [appView, setAppView] = useState<'workspace' | 'library'>('workspace');
  const [project, setProject] = useState<StoryboardProject>(createEmptyProject());
  const [intakeDraft, setIntakeDraft] = useState<CreativeIntake>(() => ({ ...createEmptyProject().intake }));
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('STANDBY');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState<string>(() => localStorage.getItem('themeColor') || '#0052FF');
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>([]);
  const [selectedLibraryProject, setSelectedLibraryProject] = useState<SavedProjectDocument | null>(null);
  const [isSavePanelOpen, setIsSavePanelOpen] = useState(false);
  const [isPersistingProject, setIsPersistingProject] = useState(false);
  const [libraryConnection, setLibraryConnection] = useState<ProjectLibraryConnection | null>(null);

  React.useEffect(() => {
    try {
      applyTheme(themeColor);
      localStorage.setItem('themeColor', themeColor);
    } catch (e) {
      console.error('Failed to apply theme', e);
    }
  }, [themeColor]);

  React.useEffect(() => {
    let isMounted = true;

    const hydrateProjectLibrary = async () => {
      const connection = await getProjectLibraryConnection();
      if (!isMounted) {
        return;
      }

      setLibraryConnection(connection);
      if (!connection) {
        setSavedProjects([]);
        setSelectedLibraryProject(null);
        return;
      }

      const projects = await listSavedProjects();
      if (!isMounted) {
        return;
      }

      setSavedProjects(projects);
    };

    hydrateProjectLibrary();

    return () => {
      isMounted = false;
    };
  }, []);

  const stage = project.metadata.stage;
  const supportsFolderExport = supportsProjectFolderExport();

  const withLoading = async (label: string, action: () => Promise<void>) => {
    setIsLoading(true);
    setLoadingLabel(label);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setLoadingLabel('STANDBY');
    }
  };

  const updateProjectMetadata = (nextStage: WorkflowStage) => ({
    stage: nextStage,
    lastGeneratedAt: new Date().toISOString(),
    formatVersion: PROJECT_FORMAT_VERSION,
  });

  const hasVisualBible = useMemo(
    () => (Object.values(project.visualBible) as string[]).some((value) => value.trim().length > 0),
    [project.visualBible]
  );
  const hasBeatMap = project.beatMap.length > 0;
  const hasStoryboard = project.scenes.length > 0;
  const storyboardAttention = project.scenes.some((scene) => scene.continuityStatus !== 'ok');
  const generatedFrameCount = project.scenes.filter((scene) => scene.imageUrl).length;
  const hasProjectContent = Boolean(
    intakeDraft.lyrics.trim() ||
      intakeDraft.concept.trim() ||
      intakeDraft.storyIdea.trim() ||
      hasVisualBible ||
      hasBeatMap ||
      hasStoryboard ||
      project.references.styleReferenceImage ||
      project.references.characterReferenceImage
  );
  const intakeSnapshotForCompare = JSON.stringify({
    ...intakeDraft,
    audioFileName: audioFile?.name,
    hasAudio: Boolean(audioFile),
  });
  const persistedIntakeForCompare = JSON.stringify(project.intake);
  const hasUnappliedIntakeChanges = intakeSnapshotForCompare !== persistedIntakeForCompare;

  const stepperSteps = useMemo<WorkflowStep[]>(() => {
    const visualBibleState =
      !hasVisualBible ? 'locked'
      : stage === 'visualBible' ? 'active'
      : hasBeatMap || hasStoryboard ? 'complete'
      : 'available';
    const beatMapState =
      !hasBeatMap ? 'locked'
      : stage === 'beatMap' ? 'active'
      : hasStoryboard ? 'complete'
      : 'available';
    const storyboardState =
      !hasStoryboard ? 'locked'
      : stage === 'storyboard' ? 'active'
      : storyboardAttention ? 'attention'
      : 'available';

    return [
      {
        stage: 'intake',
        shortLabel: 'Step 1',
        title: 'Intake',
        description: 'Define lyrics, concept, story idea, and creative defaults.',
        summary: truncate(
          `${intakeDraft.creativeMode} / ${intakeDraft.sceneDensity} density / ${intakeDraft.continuityMode}`,
          'Set your directorial brief.'
        ),
        state: stage === 'intake' ? 'active' : hasVisualBible || hasBeatMap || hasStoryboard ? 'complete' : 'available',
      },
      {
        stage: 'visualBible',
        shortLabel: 'Step 2',
        title: 'Visual Bible',
        description: 'Lock style doctrine, palette, lighting, camera language, and continuity rules.',
        summary: truncate(project.visualBible.visualThesis, 'Generate a visual thesis and approve it here.'),
        state: visualBibleState,
      },
      {
        stage: 'beatMap',
        shortLabel: 'Step 3',
        title: 'Beat Map',
        description: 'Convert the song into directorial sections with pacing and intensity.',
        summary:
          hasBeatMap ?
            `${project.beatMap.length} section(s) planned across ${project.beatMap.reduce((sum, item) => sum + item.recommendedSceneCount, 0)} recommended scenes.`
          : 'Generate section structure after the visual bible is approved.',
        state: beatMapState,
      },
      {
        stage: 'storyboard',
        shortLabel: 'Step 4',
        title: 'Storyboard',
        description: 'Edit scene cards, review continuity, and render continuity-aware images.',
        summary:
          hasStoryboard ?
            `${project.scenes.length} scene(s), ${generatedFrameCount} frame(s) rendered${storyboardAttention ? ', continuity needs review.' : '.'}`
          : 'Generate storyboard scenes after the beat map is approved.',
        state: storyboardState,
      },
    ];
  }, [generatedFrameCount, hasBeatMap, hasStoryboard, hasVisualBible, intakeDraft, project.beatMap, project.scenes, project.visualBible.visualThesis, stage, storyboardAttention]);

  const setStage = (nextStage: WorkflowStage) => {
    const canOpen =
      nextStage === 'intake' ||
      (nextStage === 'visualBible' && hasVisualBible) ||
      (nextStage === 'beatMap' && hasBeatMap) ||
      (nextStage === 'storyboard' && hasStoryboard);

    if (!canOpen) {
      return;
    }

    setProject((prev) => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        stage: nextStage,
      },
    }));
  };

  const handleIntakeChange = <K extends keyof CreativeIntake>(field: K, value: CreativeIntake[K]) => {
    setIntakeDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleStartGeneration = async () => {
    if (audioFile && audioFile.size > 10 * 1024 * 1024) {
      setError('Audio file is too large (max 10MB). Please use a smaller file or shorter clip for faster processing.');
      return;
    }

    await withLoading('GENERATING_VISUAL_BIBLE', async () => {
      const normalized = normalizeCreativeIntake({
        ...intakeDraft,
        audioFileName: audioFile?.name,
        hasAudio: Boolean(audioFile),
      });
      const visualBible = await generateVisualBible(normalized, audioFile);
      setProject({
        ...createEmptyProject(),
        intake: normalized,
        visualBible,
        metadata: updateProjectMetadata('visualBible'),
      });
      setIntakeDraft(normalized);
    });
  };

  const handleRegenerateVisualBible = async () => {
    await withLoading('REGENERATING_VISUAL_BIBLE', async () => {
      const nextIntake = normalizeCreativeIntake({
        ...intakeDraft,
        audioFileName: audioFile?.name,
        hasAudio: Boolean(audioFile),
      });
      const visualBible = await generateVisualBible(nextIntake, audioFile);
      setProject((prev) => ({
        ...prev,
        intake: nextIntake,
        visualBible,
        metadata: updateProjectMetadata('visualBible'),
      }));
      setIntakeDraft(nextIntake);
    });
  };

  const handleApproveVisualBible = async () => {
    await withLoading('GENERATING_BEAT_MAP', async () => {
      const beatMap = await generateBeatMap(project.intake, project.visualBible);
      setProject((prev) => ({
        ...prev,
        beatMap,
        metadata: updateProjectMetadata('beatMap'),
      }));
    });
  };

  const handleRegenerateBeatMap = async () => {
    await withLoading('REGENERATING_BEAT_MAP', async () => {
      const beatMap = await generateBeatMap(project.intake, project.visualBible);
      setProject((prev) => ({
        ...prev,
        beatMap,
        metadata: updateProjectMetadata('beatMap'),
      }));
    });
  };

  const handleApproveBeatMap = async () => {
    await withLoading('GENERATING_SCENES', async () => {
      const scenes = await generateSceneCards(project.intake, project.visualBible, project.beatMap);
      const audited = await auditContinuity(project.intake, project.visualBible, scenes);

      setProject((prev) => ({
        ...prev,
        scenes: audited.scenes,
        metadata: updateProjectMetadata('storyboard'),
      }));
    });
  };

  const handleUpdateVisualBible = (field: keyof VisualBible, value: string) => {
    setProject((prev) => ({
      ...prev,
      visualBible: {
        ...prev.visualBible,
        [field]: value,
      },
    }));
  };

  const handleUpdateBeatMapSection = (index: number, field: keyof BeatMapSection, value: string | number) => {
    setProject((prev) => ({
      ...prev,
      beatMap: prev.beatMap.map((section, sectionIndex) =>
        sectionIndex === index ? { ...section, [field]: value } : section
      ),
    }));
  };

  const handleUpdateScene = (id: string, field: keyof Scene, value: string) => {
    setProject((prev) => {
      const sceneIndex = prev.scenes.findIndex((scene) => scene.id === id);
      if (sceneIndex === -1) {
        return prev;
      }

      const updatedScenes = prev.scenes.map((scene) => (scene.id === id ? { ...scene, [field]: value } : scene));
      const scenesWithContinuityState = isContinuityImpactField(field) ? markContinuityStale(updatedScenes, sceneIndex) : updatedScenes;

      return {
        ...prev,
        scenes: scenesWithContinuityState,
      };
    });
  };

  const handleDeleteScene = (id: string) => {
    setProject((prev) => ({
      ...prev,
      scenes: markContinuityStale(prev.scenes.filter((scene) => scene.id !== id), 0),
    }));
  };

  const handleAddScene = () => {
    setProject((prev) => ({
      ...prev,
      scenes: markContinuityStale(
        [
          ...prev.scenes,
          createSceneDraft({
            part: 'New Scene',
            narrativePurpose: 'Add a new sequence beat.',
            sceneGoal: 'Define what this new scene contributes to the song arc.',
            emotion: 'Medium',
            description: 'Describe the new shot, continuity intent, and why it belongs here.',
          }),
        ],
        prev.scenes.length
      ),
    }));
  };

  const handleReorderScenes = (reorderedScenes: Scene[]) => {
    setProject((prev) => ({
      ...prev,
      scenes: markContinuityStale(reorderedScenes, 0),
    }));
  };

  const handleRecomputeContinuity = async () => {
    await withLoading('RECOMPUTING_CONTINUITY', async () => {
      const audited = await auditContinuity(project.intake, project.visualBible, project.scenes);
      setProject((prev) => ({
        ...prev,
        scenes: audited.scenes,
      }));
    });
  };

  const toggleProjectReference = (field: 'styleReferenceImage' | 'characterReferenceImage', imageUrl: string) => {
    setProject((prev) => ({
      ...prev,
      references: {
        ...prev.references,
        [field]: prev.references[field] === imageUrl ? null : imageUrl,
      },
      scenes: prev.scenes.length > 0 ? markContinuityStale(prev.scenes, 0) : prev.scenes,
    }));
  };

  const handleGenerateImage = async (id: string) => {
    const sceneIndex = project.scenes.findIndex((scene) => scene.id === id);
    const scene = project.scenes[sceneIndex];
    if (!scene) {
      return;
    }

    const manualReferenceIndex = getManualReferenceSceneIndex(scene.description, sceneIndex, project.scenes.length);
    const manualReferenceImage = manualReferenceIndex !== null ? project.scenes[manualReferenceIndex]?.imageUrl || null : null;
    const previousSceneImage = manualReferenceImage ? null : sceneIndex > 0 ? project.scenes[sceneIndex - 1]?.imageUrl || null : null;

    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((candidate) => (candidate.id === id ? { ...candidate, isGeneratingImage: true } : candidate)),
    }));

    try {
      const imageUrl = await generateSceneImage(scene, project, previousSceneImage, manualReferenceImage);
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((candidate) =>
          candidate.id === id ? { ...candidate, imageUrl, isGeneratingImage: false } : candidate
        ),
      }));
    } catch (e) {
      console.error('Image generation failed for scene', id, e);
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((candidate) =>
          candidate.id === id ? { ...candidate, isGeneratingImage: false } : candidate
        ),
      }));
      setError(e instanceof Error ? e.message : 'Failed to generate image.');
    }
  };

  const handleReset = () => {
    const emptyProject = createEmptyProject();
    setProject(emptyProject);
    setIntakeDraft({ ...emptyProject.intake });
    setAudioFile(null);
    setError(null);
    setNotice(null);
    setIsLoading(false);
    setLoadingLabel('STANDBY');
  };

  const handleResetDraft = () => {
    const emptyProject = createEmptyProject();
    setIntakeDraft({ ...emptyProject.intake });
    setAudioFile(null);
  };

  const handleExport = async () => {
    if (project.scenes.length === 0) {
      setError("There's nothing to export yet!");
      return;
    }

    try {
      const blob = await exportProjectArchive(project);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `storyboard-export-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to export project.');
    }
  };

  const handleImport = async (file: File) => {
    await withLoading('IMPORTING_PROJECT', async () => {
      const hydratedProject = await importProjectArchive(file);
      setProject(hydratedProject);
      setIntakeDraft({ ...hydratedProject.intake });
      setAudioFile(null);
      setNotice(`Imported project${hydratedProject.metadata.projectName ? ` "${hydratedProject.metadata.projectName}"` : ''}.`);
    });
  };

  const buildCurrentProjectSnapshot = (): StoryboardProject => ({
    ...structuredClone(project),
    intake: {
      ...intakeDraft,
      audioFileName: audioFile?.name,
      hasAudio: Boolean(audioFile),
    },
    metadata: {
      ...project.metadata,
      formatVersion: PROJECT_FORMAT_VERSION,
    },
  });

  const refreshLibraryState = async (preferredProjectId?: string | null) => {
    const connection = await getProjectLibraryConnection();
    setLibraryConnection(connection);

    if (!connection) {
      setSavedProjects([]);
      setSelectedLibraryProject(null);
      return;
    }

    const nextProjects = await listSavedProjects();
    setSavedProjects(nextProjects);

    const nextSelectedId = preferredProjectId || nextProjects[0]?.id || null;
    setSelectedLibraryProject(nextSelectedId ? await loadSavedProject(nextSelectedId) : null);
  };

  const handleOpenSavePanel = () => {
    setError(null);
    setNotice(null);
    setIsSavePanelOpen(true);
  };

  const handleSaveCurrentProject = async (name: string, chooseDifferentFolder: boolean) => {
    setIsPersistingProject(true);
    setError(null);
    setNotice(null);

    try {
      if (chooseDifferentFolder || !libraryConnection) {
        const nextConnection = await connectProjectLibraryRoot();
        setLibraryConnection(nextConnection);
      }

      const snapshot = buildCurrentProjectSnapshot();
      const { document, connection } = await saveProjectToLibrary(snapshot, {
        name,
        existingId: snapshot.metadata.projectId,
        promptForDirectory: false,
      });

      setProject(document.project);
      setIntakeDraft(document.project.intake);
      setLibraryConnection(connection);
      await refreshLibraryState(document.summary.id);
      setIsSavePanelOpen(false);
      setNotice(`Saved "${document.summary.name}" to "${connection.displayLabel}/${document.summary.directoryName}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save project.');
    } finally {
      setIsPersistingProject(false);
    }
  };

  const handleConnectLibraryFolder = async () => {
    try {
      const connection = await connectProjectLibraryRoot();
      setLibraryConnection(connection);
      await refreshLibraryState(project.metadata.projectId || null);
      setNotice(`Connected project library to "${connection.displayLabel}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to connect a project folder.');
    }
  };

  const handleOpenLibrary = async () => {
    await refreshLibraryState(project.metadata.projectId || null);
    setAppView('library');
  };

  const handleSelectLibraryProject = async (projectId: string) => {
    setSelectedLibraryProject(await loadSavedProject(projectId));
  };

  const handleOpenSavedProject = async (projectId: string) => {
    const savedProject = await loadSavedProject(projectId);
    if (!savedProject) {
      setError('Saved project could not be loaded.');
      return;
    }

    setProject(savedProject.project);
    setIntakeDraft(savedProject.project.intake);
    setAudioFile(null);
    setSelectedLibraryProject(savedProject);
    setAppView('workspace');
    setNotice(`Opened "${savedProject.summary.name}" from the project library.`);
  };

  const handleDeleteSavedProject = async (projectId: string) => {
    const deletedProject = await loadSavedProject(projectId);
    const nextProjects = await deleteSavedProject(projectId);
    setSavedProjects(nextProjects);
    const nextSelectedId = nextProjects[0]?.id || null;
    setSelectedLibraryProject(nextSelectedId ? await loadSavedProject(nextSelectedId) : null);

    if (project.metadata.projectId === projectId) {
      setProject((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          projectId: null,
          projectName: null,
        },
      }));
    }

    if (deletedProject) {
      setNotice(`Deleted "${deletedProject.summary.name}" from the project library.`);
    }
  };

  const handleExportSavedProject = async (projectId: string) => {
    const savedProject = await loadSavedProject(projectId);
    if (!savedProject) {
      setError('Saved project could not be loaded.');
      return;
    }

    try {
      const directoryName = await saveProjectDocumentToFolder(savedProject);
      setNotice(`Exported "${savedProject.summary.name}" to folder "${directoryName}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to export saved project to a folder.');
    }
  };

  const handleRenameSavedProject = async (projectId: string, nextName: string) => {
    const updatedProject = await renameSavedProject(projectId, nextName);
    if (!updatedProject) {
      setError('Saved project could not be renamed.');
      return;
    }

    await refreshLibraryState(projectId);

    if (project.metadata.projectId === projectId) {
      setProject((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          projectName: updatedProject.summary.name,
        },
      }));
    }

    setNotice(`Renamed project to "${updatedProject.summary.name}".`);
  };

  const handleToggleProjectFavorite = async (projectId: string) => {
    const updatedProject = await toggleSavedProjectFavorite(projectId);
    if (!updatedProject) {
      setError('Saved project could not be updated.');
      return;
    }

    await refreshLibraryState(projectId);
    setNotice(
      updatedProject.summary.isFavorite ?
        `Marked "${updatedProject.summary.name}" as a favorite.`
      : `Removed "${updatedProject.summary.name}" from favorites.`
    );
  };

  const systemState = isLoading ? `SYS_BUSY: ${loadingLabel}` : `SYS_READY: ${stageLabels[stage]}`;
  const activeStep = stepperSteps.find((step) => step.stage === stage);
  const currentStageNotes: Record<WorkflowStage, string> = {
    intake: 'Capture the brief clearly before generating doctrine.',
    visualBible: 'Align the world rules before section planning.',
    beatMap: 'Shape pacing and escalation before scene generation.',
    storyboard: 'Refine sequence logic and render frames with continuity context.',
  };
  const currentProjectState = project.metadata.projectName ? `Saved as "${project.metadata.projectName}". ` : '';
  const currentStageSummary =
    hasStoryboard ? `${project.scenes.length} scene(s) loaded, ${project.scenes.filter((scene) => scene.continuityStatus !== 'ok').length} warning item(s).`
    : hasBeatMap ? `${project.beatMap.length} beat section(s) ready for scene generation.`
    : hasVisualBible ? 'Visual doctrine is ready for beat-map planning.'
    : 'Start by defining the intake brief and defaults.';

  return (
    <div className="min-h-screen">
      {error && (
        <div className="fixed right-4 top-4 z-[80] max-w-md border border-red-200 bg-white p-4 shadow-lg md:right-8 md:top-20">
          <div className="mb-2 flex items-center justify-between gap-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-red-600">System Alert</div>
            <button type="button" onClick={() => setError(null)} className="font-mono text-xs uppercase text-red-600">
              Dismiss
            </button>
          </div>
          <p className="text-sm text-slate-700">{error}</p>
        </div>
      )}
      {notice && !error && (
        <div className="fixed right-4 top-4 z-[80] max-w-md border border-emerald-200 bg-white p-4 shadow-lg md:right-8 md:top-20">
          <div className="mb-2 flex items-center justify-between gap-4">
            <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-emerald-600">System Notice</div>
            <button type="button" onClick={() => setNotice(null)} className="font-mono text-xs uppercase text-emerald-600">
              Dismiss
            </button>
          </div>
          <p className="text-sm text-slate-700">{notice}</p>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex min-h-16 max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center border border-[var(--border)] bg-[linear-gradient(135deg,var(--surface-alt),white)] font-mono text-xs font-bold shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
              LL
            </div>
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-tight">
                Creative Logic Lab <span className="text-[var(--accent)]">v2.2.0</span>
              </div>
              <div className="mt-1 text-sm text-slate-600">Directed storyboard workflow with persistent step data and floating quick-edit panels.</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="status-chip">{systemState}</span>
            <button type="button" onClick={handleOpenLibrary} className="lab-button">
              Project Library
              <span className="font-mono text-[10px] text-slate-400">{savedProjects.length}</span>
            </button>
            <button type="button" onClick={handleOpenSavePanel} disabled={!hasProjectContent || isLoading} className="lab-button">
              Save Project
            </button>
            <div className="flex h-9 w-9 items-center justify-center border border-[var(--border)] bg-[var(--surface-alt)] font-mono text-xs font-bold">
              AI
            </div>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto max-w-[1600px] space-y-8">
          {appView === 'workspace' ? (
            <>
              <section>
                <div className="lab-panel overflow-hidden">
                  <div className="border-b border-[var(--border)] bg-[linear-gradient(135deg,var(--surface-alt),white)] px-5 py-4 sm:px-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                      <div>
                        <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">Project Pulse</div>
                        <h1 className="mt-2 text-3xl font-extrabold uppercase tracking-[-0.08em] text-[var(--text)] sm:text-4xl">
                          {activeStep?.title || 'Workflow'} In Focus
                        </h1>
                      </div>
                      <span className="status-chip">Current Step: {stageLabels[stage]}</span>
                    </div>
                  </div>
                  <div className="space-y-2 px-5 py-5 sm:px-6">
                    <p className="text-sm leading-7 text-slate-600">{currentStageNotes[stage]}</p>
                    <p className="text-sm leading-7 text-slate-500">
                      {currentProjectState}
                      {truncate(currentStageSummary, currentStageSummary, 150)}
                    </p>
                  </div>
                </div>
              </section>

              <WorkflowStepper steps={stepperSteps} onStepClick={setStage} />

              {stage === 'intake' && (
                <ProjectSetup
                  intake={intakeDraft}
                  audioFile={audioFile}
                  onGenerate={handleStartGeneration}
                  onImport={handleImport}
                  onResetDraft={handleResetDraft}
                  onIntakeChange={handleIntakeChange}
                  onAudioFileChange={setAudioFile}
                  isLoading={isLoading}
                />
              )}

              {stage === 'visualBible' && (
                <VisualBibleReview
                  visualBible={project.visualBible}
                  isLoading={isLoading}
                  onChange={handleUpdateVisualBible}
                  onBack={() => setStage('intake')}
                  onRegenerate={handleRegenerateVisualBible}
                  onApprove={handleApproveVisualBible}
                />
              )}

              {stage === 'beatMap' && (
                <BeatMapReview
                  beatMap={project.beatMap}
                  isLoading={isLoading}
                  onChange={handleUpdateBeatMapSection}
                  onBack={() => setStage('visualBible')}
                  onRegenerate={handleRegenerateBeatMap}
                  onApprove={handleApproveBeatMap}
                />
              )}

              {stage === 'storyboard' && (
                <Storyboard
                  project={project}
                  onUpdateScene={handleUpdateScene}
                  onDeleteScene={handleDeleteScene}
                  onAddScene={handleAddScene}
                  onReorderScenes={handleReorderScenes}
                  onGenerateImage={handleGenerateImage}
                  onReset={handleReset}
                  onExport={handleExport}
                  onRecomputeContinuity={handleRecomputeContinuity}
                  onSetStyleReference={(imageUrl) => toggleProjectReference('styleReferenceImage', imageUrl)}
                  onSetCharacterReference={(imageUrl) => toggleProjectReference('characterReferenceImage', imageUrl)}
                  onPasteStyleReference={(base64Image) => toggleProjectReference('styleReferenceImage', base64Image)}
                  onPasteCharacterReference={(base64Image) => toggleProjectReference('characterReferenceImage', base64Image)}
                  themeColor={themeColor}
                  onThemeColorChange={setThemeColor}
                />
              )}
            </>
          ) : (
            <ProjectLibraryPage
              projects={savedProjects}
              selectedProject={selectedLibraryProject}
              activeProjectId={project.metadata.projectId || null}
              libraryConnection={libraryConnection}
              onBack={() => setAppView('workspace')}
              onConnectFolder={handleConnectLibraryFolder}
              onSelectProject={handleSelectLibraryProject}
              onOpenProject={handleOpenSavedProject}
              onDeleteProject={handleDeleteSavedProject}
              onExportProject={handleExportSavedProject}
              onRenameProject={handleRenameSavedProject}
              onToggleFavorite={handleToggleProjectFavorite}
              supportsFolderExport={supportsFolderExport}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">
            © 2026 Creative Logic Lab // Directed Stepper Workflow
          </div>
          <div className="flex flex-wrap gap-4 font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">
            <span>System Status</span>
            <span>Prompt Engine</span>
            <span>Continuity Audit</span>
            <span>Floating Review Panels</span>
          </div>
        </div>
      </footer>

      {isSavePanelOpen && (
        <ProjectSavePanel
          initialName={project.metadata.projectName || deriveProjectName(buildCurrentProjectSnapshot())}
          isSaving={isPersistingProject}
          supportsFolderExport={supportsFolderExport}
          libraryConnection={libraryConnection}
          hasUnappliedIntakeChanges={hasUnappliedIntakeChanges}
          onClose={() => setIsSavePanelOpen(false)}
          onSaveToProjectFolder={(name) => handleSaveCurrentProject(name, false)}
          onChooseFolderAndSave={(name) => handleSaveCurrentProject(name, true)}
        />
      )}
    </div>
  );
}

export default App;
