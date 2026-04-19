import { beforeEach, describe, expect, it } from 'vitest';
import { loadSavedProject, renameSavedProject, resetProjectLibraryForTests, saveProjectToLibrary, toggleSavedProjectFavorite } from './projectLibrary';
import { createEmptyProject, createSceneDraft } from './storyboardProject';
import { setupMockProjectFileSystem } from './testFileSystem';

describe('project library utilities', () => {
  beforeEach(() => {
    localStorage.clear();
    resetProjectLibraryForTests();
    setupMockProjectFileSystem();
  });

  it('saves a project document with image metadata and reloads it from the library', async () => {
    const project = createEmptyProject();
    project.metadata.stage = 'storyboard';
    project.intake.concept = 'Chrome glow heartbreak';
    project.scenes = [
      createSceneDraft({
        id: 'scene-1',
        part: 'Verse 1',
        imageUrl: 'data:image/png;base64,QUFB',
      }),
    ];
    project.references.styleReferenceImage = 'data:image/png;base64,QkJC';

    const { document, summaries } = await saveProjectToLibrary(project, { name: 'Neon Library Test' });
    const loaded = await loadSavedProject(document.summary.id);

    expect(summaries).toHaveLength(1);
    expect(document.summary.name).toBe('Neon Library Test');
    expect(document.imageMetadata).toHaveLength(2);
    expect(document.imageMetadata[0].role).toBe('scene');
    expect(document.imageMetadata[1].role).toBe('styleReference');
    expect(loaded?.project.metadata.projectName).toBe('Neon Library Test');
    expect(loaded?.summary.sceneCount).toBe(1);
    expect(localStorage.length).toBe(0);
  });

  it('renames and favorites a saved project while preserving project metadata', async () => {
    const project = createEmptyProject();
    project.intake.concept = 'Night rain romance';

    const { document } = await saveProjectToLibrary(project, { name: 'Original Name' });
    const renamed = await renameSavedProject(document.summary.id, 'Renamed Favorite Project');
    const favorited = await toggleSavedProjectFavorite(document.summary.id);

    expect(renamed?.summary.name).toBe('Renamed Favorite Project');
    expect(renamed?.project.metadata.projectName).toBe('Renamed Favorite Project');
    expect(favorited?.summary.isFavorite).toBe(true);
    expect((await loadSavedProject(document.summary.id))?.summary.isFavorite).toBe(true);
  });
});
