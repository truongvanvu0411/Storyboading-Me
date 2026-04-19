import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { exportProjectArchive, importProjectArchive } from './projectArchive';
import { createEmptyProject, createSceneDraft } from './storyboardProject';

describe('project archive utilities', () => {
  it('roundtrips a new-format project with images and references', async () => {
    const project = createEmptyProject();
    project.metadata.stage = 'storyboard';
    project.visualBible.visualThesis = 'Reflective urban melancholy';
    project.scenes = [
      createSceneDraft({
        id: 'scene-1',
        part: 'Intro',
        imageUrl: 'data:image/png;base64,QUFB',
        narrativePurpose: 'Set the world',
      }),
    ];
    project.references.styleReferenceImage = 'data:image/png;base64,QkJC';
    project.references.characterReferenceImage = 'data:image/png;base64,Q0ND';

    const blob = await exportProjectArchive(project);
    const file = new File([blob], 'project.zip', { type: 'application/zip' });
    const imported = await importProjectArchive(file);

    expect(imported.metadata.stage).toBe('storyboard');
    expect(imported.visualBible.visualThesis).toBe('Reflective urban melancholy');
    expect(imported.scenes[0].imageUrl).toContain('data:image/png;base64');
    expect(imported.references.styleReferenceImage).toContain('data:image/png;base64');
    expect(imported.references.characterReferenceImage).toContain('data:image/png;base64');
  });

  it('imports an old-format archive and hydrates missing fields', async () => {
    const zip = new JSZip();
    zip.file(
      'storyboard.json',
      JSON.stringify({
        scenes: [
          {
            id: 'legacy-1',
            part: 'Intro',
            timecode: '0:00 - 0:10',
            description: 'Legacy scene',
            cameraMovement: 'Slow pan',
            assets: 'Chair',
            setting: 'Studio',
            lighting: 'Soft wash',
            characterExpression: 'Focused',
            lyrics: 'hello',
          },
        ],
      })
    );

    const blob = await zip.generateAsync({ type: 'blob' });
    const file = new File([blob], 'legacy.zip', { type: 'application/zip' });
    const imported = await importProjectArchive(file);

    expect(imported.metadata.stage).toBe('storyboard');
    expect(imported.scenes[0].shotType).toBe('Medium shot');
    expect(imported.references.styleReferenceImage).toBeNull();
  });
});
