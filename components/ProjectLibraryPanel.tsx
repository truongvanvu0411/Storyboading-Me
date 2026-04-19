import React from 'react';
import { ProjectImageMetadata, SavedProjectDocument, SavedProjectSummary } from '../types';
import FloatingPanel from './FloatingPanel';

interface ProjectLibraryPanelProps {
  projects: SavedProjectSummary[];
  selectedProject: SavedProjectDocument | null;
  activeProjectId: string | null;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onOpenProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProject: (projectId: string) => void;
  supportsFolderExport: boolean;
}

const StatTile: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-3">
    <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">{label}</div>
    <div className="mt-2 text-sm font-semibold text-[var(--text)]">{value}</div>
  </div>
);

const ImageMetadataRow: React.FC<{ item: ProjectImageMetadata }> = ({ item }) => (
  <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">{item.label}</div>
        <div className="mt-1 text-sm text-slate-600">
          {item.scenePart ? `${item.scenePart} // ` : ''}
          {item.role}
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">{item.storageType}</span>
    </div>
    <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
      <div>MIME: {item.mimeType}</div>
      <div>Bytes: {item.byteLength.toLocaleString()}</div>
      <div>Ext: {item.extension}</div>
      <div>Source: {item.sourcePath || 'embedded in project snapshot'}</div>
    </div>
  </div>
);

const ProjectLibraryPanel: React.FC<ProjectLibraryPanelProps> = ({
  projects,
  selectedProject,
  activeProjectId,
  onClose,
  onSelectProject,
  onOpenProject,
  onDeleteProject,
  onExportProject,
  supportsFolderExport,
}) => {
  return (
    <FloatingPanel
      title="Project Library"
      eyebrow="Saved Sessions"
      description="Browse saved storyboard projects, inspect image metadata, and reopen an earlier session without importing a ZIP."
      onClose={onClose}
      widthClassName="max-w-6xl"
    >
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="lab-label">Saved Projects</div>
            <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">{projects.length} total</span>
          </div>

          {projects.length === 0 ? (
            <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-6 text-sm leading-6 text-slate-600">
              No saved projects yet. Save your current storyboard to start building a reusable project library.
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className={`w-full border px-4 py-4 text-left transition-colors ${
                    selectedProject?.summary.id === project.id ?
                      'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">{project.stage}</div>
                      <div className="mt-2 text-sm font-semibold text-[var(--text)]">{project.name}</div>
                    </div>
                    {activeProjectId === project.id && (
                      <span className="font-mono text-[9px] font-bold uppercase tracking-tight text-emerald-600">Open</span>
                    )}
                  </div>
                  <div className="mt-3 text-sm leading-6 text-slate-500">{project.conceptSnippet}</div>
                  <div className="mt-3 font-mono text-[10px] uppercase tracking-tight text-slate-400">
                    {project.sceneCount} scenes // {project.generatedFrameCount} frames // updated {new Date(project.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="space-y-5">
          {!selectedProject ? (
            <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-6 py-10 text-center">
              <div className="font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">Select A Project</div>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
                Pick any saved project from the library list to inspect its detail, image metadata, and reopen it into the workspace.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
                <div className="lab-panel p-5">
                  <div className="mb-4 flex items-start justify-between gap-4 border-b border-[var(--border)] pb-3">
                    <div>
                      <div className="lab-label">Project Detail</div>
                      <h3 className="mt-2 text-2xl font-extrabold uppercase tracking-[-0.06em] text-[var(--text)]">{selectedProject.summary.name}</h3>
                    </div>
                    <span className="status-chip">{selectedProject.summary.stage}</span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile label="Scenes" value={String(selectedProject.summary.sceneCount).padStart(2, '0')} />
                    <StatTile label="Frames" value={String(selectedProject.summary.generatedFrameCount).padStart(2, '0')} />
                    <StatTile label="Refs" value={String(selectedProject.summary.referenceCount).padStart(2, '0')} />
                    <StatTile label="Images" value={String(selectedProject.summary.imageMetadataCount).padStart(2, '0')} />
                  </div>

                  <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                    <p><span className="font-semibold text-[var(--text)]">Concept:</span> {selectedProject.summary.conceptSnippet}</p>
                    <p><span className="font-semibold text-[var(--text)]">Created:</span> {new Date(selectedProject.summary.createdAt).toLocaleString()}</p>
                    <p><span className="font-semibold text-[var(--text)]">Updated:</span> {new Date(selectedProject.summary.updatedAt).toLocaleString()}</p>
                    <p><span className="font-semibold text-[var(--text)]">Folder:</span> {selectedProject.summary.directoryName}</p>
                  </div>
                </div>

                <div className="lab-panel p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                    <div className="lab-label">Quick Actions</div>
                    {activeProjectId === selectedProject.summary.id && (
                      <span className="font-mono text-[10px] font-bold uppercase tracking-tight text-emerald-600">Current Session</span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <button type="button" onClick={() => onOpenProject(selectedProject.summary.id)} className="lab-button lab-button-primary w-full">
                      Open In Workspace
                    </button>
                    {supportsFolderExport && (
                      <button type="button" onClick={() => onExportProject(selectedProject.summary.id)} className="lab-button w-full">
                        Export JSON Files To Folder
                      </button>
                    )}
                    <button type="button" onClick={() => onDeleteProject(selectedProject.summary.id)} className="lab-button w-full text-red-600 hover:bg-red-50">
                      Delete From Library
                    </button>
                  </div>
                </div>
              </div>

              {selectedProject.summary.coverImageUrl && (
                <div className="lab-panel overflow-hidden">
                  <div className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-5 py-3">
                    <div className="lab-label">Cover Preview</div>
                  </div>
                  <img
                    src={selectedProject.summary.coverImageUrl}
                    alt={selectedProject.summary.name}
                    className="aspect-[16/7] w-full object-cover"
                  />
                </div>
              )}

              <div className="lab-panel p-5">
                <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="lab-label">Image Metadata</div>
                  <span className="font-mono text-[10px] uppercase tracking-tight text-slate-400">{selectedProject.imageMetadata.length} assets</span>
                </div>

                <div className="space-y-3">
                  {selectedProject.imageMetadata.length === 0 ? (
                    <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4 text-sm text-slate-600">
                      This project does not currently have saved image metadata.
                    </div>
                  ) : (
                    selectedProject.imageMetadata.map((item) => <ImageMetadataRow key={item.id} item={item} />)
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </FloatingPanel>
  );
};

export default ProjectLibraryPanel;
