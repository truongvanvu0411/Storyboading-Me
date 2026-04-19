import React, { useEffect, useMemo, useState } from 'react';
import { ProjectLibraryConnection, SavedProjectDocument, SavedProjectSummary, WorkflowStage } from '../types';

interface ProjectLibraryPageProps {
  projects: SavedProjectSummary[];
  selectedProject: SavedProjectDocument | null;
  activeProjectId: string | null;
  libraryConnection: ProjectLibraryConnection | null;
  onBack: () => void;
  onConnectFolder: () => Promise<void> | void;
  onSelectProject: (projectId: string) => Promise<void> | void;
  onOpenProject: (projectId: string) => Promise<void> | void;
  onDeleteProject: (projectId: string) => Promise<void> | void;
  onExportProject: (projectId: string) => Promise<void> | void;
  onRenameProject: (projectId: string, nextName: string) => Promise<void> | void;
  onToggleFavorite: (projectId: string) => Promise<void> | void;
  supportsFolderExport: boolean;
}

type ProjectSortMode = 'favoriteUpdated' | 'updated' | 'name' | 'sceneCount' | 'frames';

const stageOptions: Array<{ value: 'all' | WorkflowStage; label: string }> = [
  { value: 'all', label: 'All Stages' },
  { value: 'intake', label: 'Intake' },
  { value: 'visualBible', label: 'Visual Bible' },
  { value: 'beatMap', label: 'Beat Map' },
  { value: 'storyboard', label: 'Storyboard' },
];

const summaryCardClass = 'lab-panel p-5';

const SummaryCard: React.FC<{ label: string; value: string; note: string }> = ({ label, value, note }) => (
  <div className={summaryCardClass}>
    <div className="lab-label">{label}</div>
    <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-[var(--text)]">{value}</div>
    <p className="mt-2 text-sm leading-6 text-slate-500">{note}</p>
  </div>
);

const ProjectChip: React.FC<{ children: React.ReactNode; accent?: boolean }> = ({ children, accent = false }) => (
  <span
    className={`inline-flex items-center border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-tight ${
      accent ?
        'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
      : 'border-[var(--border)] bg-[var(--surface-alt)] text-slate-500'
    }`}
  >
    {children}
  </span>
);

const sortOptions: Array<{ value: ProjectSortMode; label: string }> = [
  { value: 'favoriteUpdated', label: 'Favorites Then Recent' },
  { value: 'updated', label: 'Recently Updated' },
  { value: 'name', label: 'Name A-Z' },
  { value: 'sceneCount', label: 'Most Scenes' },
  { value: 'frames', label: 'Most Frames' },
];

const ProjectLibraryPage: React.FC<ProjectLibraryPageProps> = ({
  projects,
  selectedProject,
  activeProjectId,
  libraryConnection,
  onBack,
  onConnectFolder,
  onSelectProject,
  onOpenProject,
  onDeleteProject,
  onExportProject,
  onRenameProject,
  onToggleFavorite,
  supportsFolderExport,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | WorkflowStage>('all');
  const [assetFilter, setAssetFilter] = useState<'all' | 'hasFrames' | 'hasReferences'>('all');
  const [sortMode, setSortMode] = useState<ProjectSortMode>('favoriteUpdated');
  const [renameDraft, setRenameDraft] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [compareProjectId, setCompareProjectId] = useState<string>('none');

  const filteredProjects = useMemo(() => {
    const results = projects.filter((project) => {
      const matchesSearch =
        !search.trim() ||
        `${project.name} ${project.conceptSnippet} ${project.stage}`.toLowerCase().includes(search.trim().toLowerCase());
      const matchesStage = stageFilter === 'all' || project.stage === stageFilter;
      const matchesAsset =
        assetFilter === 'all' ||
        (assetFilter === 'hasFrames' && project.generatedFrameCount > 0) ||
        (assetFilter === 'hasReferences' && project.referenceCount > 0);

      return matchesSearch && matchesStage && matchesAsset;
    });

    return results.sort((left, right) => {
      if (sortMode === 'favoriteUpdated') {
        if (left.isFavorite !== right.isFavorite) {
          return left.isFavorite ? -1 : 1;
        }

        return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      }

      if (sortMode === 'updated') {
        return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      }

      if (sortMode === 'name') {
        return left.name.localeCompare(right.name);
      }

      if (sortMode === 'sceneCount') {
        return right.sceneCount - left.sceneCount || new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      }

      return right.generatedFrameCount - left.generatedFrameCount || new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
    });
  }, [assetFilter, projects, search, sortMode, stageFilter]);

  const selectedId = selectedProject?.summary.id || filteredProjects[0]?.id || null;
  const selectedProjectSummary = projects.find((project) => project.id === selectedId);
  const emptyFilterState = projects.length > 0 && filteredProjects.length === 0;
  const totalFrames = projects.reduce((sum, project) => sum + project.generatedFrameCount, 0);
  const totalAssets = projects.reduce((sum, project) => sum + project.imageMetadataCount, 0);
  const favoriteCount = projects.filter((project) => project.isFavorite).length;
  const compareCandidates = projects.filter((project) => project.id !== selectedId);
  const compareProject = compareProjectId !== 'none' ? projects.find((project) => project.id === compareProjectId) || null : null;
  const selectedCoverImage = selectedProject?.summary.coverImageUrl || selectedProject?.project.scenes.find((scene) => scene.imageUrl)?.imageUrl || null;

  useEffect(() => {
    setRenameDraft(selectedProject?.summary.name || '');
    setIsRenaming(false);
  }, [selectedProject?.summary.id, selectedProject?.summary.name]);

  useEffect(() => {
    if (!compareProject || compareProject.id === selectedId) {
      return;
    }

    const exists = compareCandidates.some((project) => project.id === compareProject.id);
    if (!exists) {
      setCompareProjectId('none');
    }
  }, [compareCandidates, compareProject, selectedId]);

  const handleRenameCommit = () => {
    if (!selectedProject) {
      return;
    }

    onRenameProject(selectedProject.summary.id, renameDraft);
    setIsRenaming(false);
  };

  return (
    <section className="space-y-8">
      <div className="lab-panel overflow-hidden">
        <div className="border-b border-[var(--border)] bg-[linear-gradient(135deg,var(--surface-alt),white)] px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">Project Library</div>
              <h2 className="mt-2 text-4xl font-extrabold uppercase tracking-[-0.08em] text-[var(--text)] sm:text-5xl">
                Saved Sessions Hub
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
                Browse the projects stored inside your connected storyboard folder. Search by concept, filter by stage or asset state, favorite priority projects, rename them inline, and compare two saved sessions before reopening one.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onConnectFolder} className="lab-button">
                {libraryConnection ? 'Change Project Folder' : 'Connect Project Folder'}
              </button>
              <button type="button" onClick={onBack} className="lab-button">
                Back To Workspace
              </button>
              {selectedProject && (
                <button type="button" onClick={() => onOpenProject(selectedProject.summary.id)} className="lab-button lab-button-primary">
                  Open Selected Project
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="lab-panel p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="lab-label">Storage Source</div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {libraryConnection ?
                    `Projects are loading from ${libraryConnection.displayLabel}.`
                  : supportsFolderExport ?
                    'Connect a repo folder first. The app will save and read project JSON directly from disk instead of browser localStorage.'
                  : 'This browser does not support direct folder saving, so the project library is unavailable here.'}
                </p>
              </div>
              {libraryConnection && <ProjectChip accent>{libraryConnection.displayLabel}</ProjectChip>}
            </div>
          </div>

          <div className="lab-panel p-5">
            <div className="mb-4 flex flex-col gap-2 border-b border-[var(--border)] pb-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="lab-label">Browse Controls</div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Search by name or concept, then narrow the library with stage, asset, and sort controls.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ProjectChip>{filteredProjects.length} visible</ProjectChip>
                <ProjectChip>{projects.length} total</ProjectChip>
                <ProjectChip accent>{favoriteCount} favorites</ProjectChip>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_220px_220px_240px]">
              <label className="block md:col-span-2 xl:col-span-1">
                <span className="mb-2 block lab-label">Search</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by project name, concept, or stage"
                  className="lab-input"
                />
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Stage</span>
                <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value as 'all' | WorkflowStage)} className="lab-input">
                  {stageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Assets</span>
                <select value={assetFilter} onChange={(event) => setAssetFilter(event.target.value as 'all' | 'hasFrames' | 'hasReferences')} className="lab-input">
                  <option value="all">All Assets</option>
                  <option value="hasFrames">Has Frames</option>
                  <option value="hasReferences">Has References</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block lab-label">Sort By</span>
                <select value={sortMode} onChange={(event) => setSortMode(event.target.value as ProjectSortMode)} className="lab-input">
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ProjectChip>{projects.filter((project) => project.generatedFrameCount > 0).length} projects with frames</ProjectChip>
            <ProjectChip>{projects.filter((project) => project.referenceCount > 0).length} projects with refs</ProjectChip>
            <ProjectChip>{projects.filter((project) => project.stage === 'storyboard').length} storyboard-ready</ProjectChip>
            {stageFilter !== 'all' && <ProjectChip accent>filter: {stageFilter}</ProjectChip>}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Saved Projects" value={String(projects.length).padStart(2, '0')} note="All storyboard sessions currently stored in your library." />
            <SummaryCard label="Favorites" value={String(favoriteCount).padStart(2, '0')} note="Pinned projects that stay prioritized while browsing." />
            <SummaryCard label="Rendered Frames" value={String(totalFrames).padStart(2, '0')} note="Scene renders attached across every saved project." />
            <SummaryCard label="Tracked Assets" value={String(totalAssets).padStart(2, '0')} note="Image metadata rows stored across the library." />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <section className="space-y-5">
          <div className="section-rule">
            <div className="lab-label text-sm">Thumbnail Grid</div>
            <span className="font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Searchable Project Cards</span>
          </div>

          {!libraryConnection && supportsFolderExport ? (
            <div className="lab-panel px-6 py-10 text-center">
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">No Project Folder Connected</div>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
                Choose the repo folder you want to use for storyboard storage, then save a workspace to create the on-disk library index and project JSON files.
              </p>
              <button type="button" onClick={onConnectFolder} className="lab-button lab-button-primary mt-5">
                Connect Project Folder
              </button>
            </div>
          ) : projects.length === 0 ? (
            <div className="lab-panel px-6 py-10 text-center">
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">No Saved Projects</div>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
                Save the current workspace first, then come back here to manage it from the connected project folder.
              </p>
            </div>
          ) : emptyFilterState ? (
            <div className="lab-panel px-6 py-10 text-center">
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">No Matching Results</div>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
                Try clearing the search or switching the filters. Your saved projects are still in the library; they just do not match the current view.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {filteredProjects.map((project) => {
                const isSelected = selectedId === project.id;
                const isActive = activeProjectId === project.id;

                return (
                  <article
                    key={project.id}
                    className={`lab-panel overflow-hidden transition-transform hover:-translate-y-1 ${
                      isSelected ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--canvas)]' : ''
                    }`}
                  >
                    <button type="button" onClick={() => onSelectProject(project.id)} className="block w-full text-left">
                      <div className="relative">
                        {project.coverImageUrl ? (
                          <img src={project.coverImageUrl} alt={project.name} className="aspect-[16/10] w-full object-cover" />
                        ) : (
                          <div className="flex aspect-[16/10] items-center justify-center bg-[var(--surface-alt)]">
                            <div className="text-center">
                              <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">No Cover</div>
                              <div className="mt-2 text-sm text-slate-500">Save rendered scenes to populate thumbnails.</div>
                            </div>
                          </div>
                        )}

                        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                          <ProjectChip>{project.stage}</ProjectChip>
                          {project.isFavorite && <ProjectChip accent>favorite</ProjectChip>}
                          {isActive && <ProjectChip>open</ProjectChip>}
                        </div>
                      </div>

                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-lg font-extrabold uppercase tracking-[-0.05em] text-[var(--text)]">{project.name}</div>
                            <div className="mt-1 font-mono text-[10px] uppercase tracking-tight text-slate-400">
                              updated {new Date(project.updatedAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        <p className="text-sm leading-6 text-slate-600">{project.conceptSnippet}</p>

                        <div className="flex flex-wrap gap-2">
                          <ProjectChip>{project.sceneCount} scenes</ProjectChip>
                          <ProjectChip>{project.generatedFrameCount} frames</ProjectChip>
                          <ProjectChip>{project.referenceCount} refs</ProjectChip>
                          <ProjectChip>{project.imageMetadataCount} assets</ProjectChip>
                        </div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(project.id)}
                        className={`lab-button min-h-[46px] w-full border-0 ${project.isFavorite ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : ''}`}
                      >
                        {project.isFavorite ? 'Unfavorite' : 'Favorite'}
                      </button>
                      <button type="button" onClick={() => onSelectProject(project.id)} className="lab-button min-h-[46px] w-full border-0">
                        Inspect
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <div className="section-rule">
            <div className="lab-label text-sm">Project Detail</div>
            <span className="font-mono text-[10px] uppercase tracking-tight text-[var(--accent)]">Selection Inspector</span>
          </div>

          {!selectedProject || !selectedProjectSummary ? (
            <div className="lab-panel px-6 py-10 text-center">
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">Select A Project</div>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
                Pick a card from the grid to inspect project detail, review image metadata, and open it in the main storyboard workspace.
              </p>
            </div>
          ) : (
            <>
              <div className="lab-panel overflow-hidden">
                {selectedCoverImage ? (
                  <img src={selectedCoverImage} alt={selectedProject.summary.name} className="aspect-[16/8] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[16/8] items-center justify-center bg-[var(--surface-alt)]">
                    <div className="text-center">
                      <div className="font-mono text-[10px] uppercase tracking-tight text-slate-400">No Cover Preview</div>
                      <p className="mt-2 text-sm text-slate-500">This saved session has not stored a display thumbnail yet.</p>
                    </div>
                  </div>
                )}

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="lab-label">Project Detail</div>
                      {isRenaming ? (
                        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                          <input
                            value={renameDraft}
                            onChange={(event) => setRenameDraft(event.target.value)}
                            className="lab-input"
                            aria-label="Rename selected project"
                          />
                          <div className="flex gap-2">
                            <button type="button" onClick={handleRenameCommit} className="lab-button lab-button-primary">
                              Save Name
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenameDraft(selectedProject.summary.name);
                                setIsRenaming(false);
                              }}
                              className="lab-button"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <h3 className="mt-2 text-3xl font-extrabold uppercase tracking-[-0.06em] text-[var(--text)]">{selectedProject.summary.name}</h3>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ProjectChip>{selectedProject.summary.stage}</ProjectChip>
                      {selectedProject.summary.isFavorite && <ProjectChip accent>favorite</ProjectChip>}
                      {activeProjectId === selectedProject.summary.id && <ProjectChip>current session</ProjectChip>}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
                      <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Concept</div>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{selectedProject.summary.conceptSnippet}</p>
                    </div>
                    <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
                      <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Directory</div>
                      <p className="mt-2 break-all font-mono text-[11px] leading-6 text-slate-600">
                        {libraryConnection ? `${libraryConnection.displayLabel}/${selectedProject.summary.directoryName}` : selectedProject.summary.directoryName}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard label="Scenes" value={String(selectedProject.summary.sceneCount).padStart(2, '0')} note="Storyboard units in this save." />
                    <SummaryCard label="Frames" value={String(selectedProject.summary.generatedFrameCount).padStart(2, '0')} note="Rendered scene images attached." />
                    <SummaryCard label="Refs" value={String(selectedProject.summary.referenceCount).padStart(2, '0')} note="Global reference assets preserved." />
                    <SummaryCard label="Assets" value={String(selectedProject.summary.imageMetadataCount).padStart(2, '0')} note="Image metadata rows stored with the project." />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button type="button" onClick={() => onOpenProject(selectedProject.summary.id)} className="lab-button lab-button-primary w-full">
                      Open In Workspace
                    </button>
                    {supportsFolderExport && (
                      <button type="button" onClick={() => onExportProject(selectedProject.summary.id)} className="lab-button w-full">
                        Copy JSON To Another Folder
                      </button>
                    )}
                    <button type="button" onClick={() => onToggleFavorite(selectedProject.summary.id)} className="lab-button w-full">
                      {selectedProject.summary.isFavorite ? 'Remove Favorite' : 'Mark Favorite'}
                    </button>
                    <button type="button" onClick={() => setIsRenaming(true)} className="lab-button w-full">
                      Rename Project
                    </button>
                    <button type="button" onClick={() => onDeleteProject(selectedProject.summary.id)} className="lab-button w-full text-red-600 hover:bg-red-50 sm:col-span-2">
                      Delete From Library
                    </button>
                  </div>

                  <div className="grid gap-3 text-sm leading-6 text-slate-600 sm:grid-cols-2">
                    <div><span className="font-semibold text-[var(--text)]">Created:</span> {new Date(selectedProject.summary.createdAt).toLocaleString()}</div>
                    <div><span className="font-semibold text-[var(--text)]">Updated:</span> {new Date(selectedProject.summary.updatedAt).toLocaleString()}</div>
                  </div>
                </div>
              </div>

              <div className="lab-panel p-5">
                <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="lab-label">Quick Compare</div>
                  <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">Two Project Snapshot</span>
                </div>

                {compareCandidates.length === 0 ? (
                  <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4 text-sm text-slate-600">
                    Save at least one more project to unlock quick compare.
                  </div>
                ) : (
                  <>
                    <label className="block">
                      <span className="mb-2 block lab-label">Compare Against</span>
                      <select value={compareProjectId} onChange={(event) => setCompareProjectId(event.target.value)} className="lab-input">
                        <option value="none">Select another saved project</option>
                        {compareCandidates.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    {compareProject && (
                      <div className="mt-4 grid gap-4 lg:grid-cols-2">
                        {[selectedProject.summary, compareProject].map((project, index) => (
                          <div key={project.id} className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">
                                {index === 0 ? 'Primary' : 'Compare'}
                              </div>
                              {project.isFavorite && <ProjectChip accent>favorite</ProjectChip>}
                            </div>
                            <div className="mt-2 text-lg font-extrabold uppercase tracking-[-0.04em] text-[var(--text)]">{project.name}</div>
                            <div className="mt-3 grid gap-2 text-sm text-slate-600">
                              <div>Stage: {project.stage}</div>
                              <div>Scenes: {project.sceneCount}</div>
                              <div>Frames: {project.generatedFrameCount}</div>
                              <div>Refs: {project.referenceCount}</div>
                              <div>Assets: {project.imageMetadataCount}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="lab-panel p-5">
                <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="lab-label">Image Metadata</div>
                  <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">
                    {selectedProject.imageMetadata.length} asset rows
                  </span>
                </div>

                {selectedProject.imageMetadata.length === 0 ? (
                  <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4 text-sm text-slate-600">
                    This project does not currently have saved image metadata.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedProject.imageMetadata.map((item) => (
                      <div key={item.id} className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">{item.label}</div>
                            <div className="mt-1 text-sm text-slate-600">
                              {item.scenePart ? `${item.scenePart} // ` : ''}
                              {item.role}
                            </div>
                          </div>
                          <ProjectChip>{item.storageType}</ProjectChip>
                        </div>
                        <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                          <div>MIME: {item.mimeType}</div>
                          <div>Bytes: {item.byteLength.toLocaleString()}</div>
                          <div>Ext: {item.extension}</div>
                          <div>Source: {item.sourcePath || 'embedded in project snapshot'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
};

export default ProjectLibraryPage;
