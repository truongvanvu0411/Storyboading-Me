import React, { useEffect, useState } from 'react';
import FloatingPanel from './FloatingPanel';
import { ProjectLibraryConnection } from '../types';

interface ProjectSavePanelProps {
  initialName: string;
  isSaving: boolean;
  supportsFolderExport: boolean;
  libraryConnection: ProjectLibraryConnection | null;
  hasUnappliedIntakeChanges: boolean;
  onClose: () => void;
  onSaveToProjectFolder: (name: string) => Promise<void> | void;
  onChooseFolderAndSave: (name: string) => Promise<void> | void;
}

const ProjectSavePanel: React.FC<ProjectSavePanelProps> = ({
  initialName,
  isSaving,
  supportsFolderExport,
  libraryConnection,
  hasUnappliedIntakeChanges,
  onClose,
  onSaveToProjectFolder,
  onChooseFolderAndSave,
}) => {
  const [projectName, setProjectName] = useState(initialName);

  useEffect(() => {
    setProjectName(initialName);
  }, [initialName]);

  return (
    <FloatingPanel
      title="Save Project"
      eyebrow="Project Folder"
      description="Save the current storyboard directly into a real folder on disk. The connected project folder becomes the source of truth for your saved project list and detail view."
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" onClick={onClose} className="lab-button">
            Cancel
          </button>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => onSaveToProjectFolder(projectName)} disabled={isSaving || !supportsFolderExport} className="lab-button lab-button-primary">
              {isSaving ? 'Saving...' : libraryConnection ? 'Save To Connected Folder' : 'Choose Folder & Save'}
            </button>
            <button type="button" onClick={() => onChooseFolderAndSave(projectName)} disabled={isSaving || !supportsFolderExport} className="lab-button">
              {isSaving ? 'Saving...' : libraryConnection ? 'Switch Folder' : 'Pick Different Folder'}
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-2 block lab-label">Project Name</span>
            <input
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              className="lab-input"
              placeholder="Enter a project name"
            />
          </label>

          {hasUnappliedIntakeChanges && (
            <div className="border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
              <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight">Draft Notice</div>
              You have intake edits that have not been regenerated downstream yet. This save will preserve the visible intake draft and the current generated outputs as they are now.
            </div>
          )}

          <div className="border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-4 text-sm text-slate-600">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">Connected Folder</div>
            <div className="font-mono text-[11px] text-slate-500">
              {supportsFolderExport ?
                libraryConnection?.displayLabel || 'No folder connected yet. The app will ask you to choose one before the first save.'
              : 'This browser does not support direct folder saving.'}
            </div>
          </div>
        </div>

        <div className="lab-panel-muted p-5">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
            <div className="lab-label">Save Contents</div>
            <span className="font-mono text-[9px] uppercase tracking-tight text-slate-400">JSON Pack</span>
          </div>

          <div className="space-y-3 text-sm leading-6 text-slate-600">
            <p>The save payload includes the full storyboard project state for the current workflow stage.</p>
            <p>Each save writes directly into the selected folder under:</p>
            <ul className="space-y-1 font-mono text-[11px] text-slate-500">
              <li>`storyboard-projects/&lt;project-folder&gt;/project.json`</li>
              <li>`storyboard-projects/&lt;project-folder&gt;/project-summary.json`</li>
              <li>`storyboard-projects/&lt;project-folder&gt;/image-metadata.json`</li>
              <li>`storyboard-projects/index.json`</li>
            </ul>
          </div>
        </div>
      </div>
    </FloatingPanel>
  );
};

export default ProjectSavePanel;
