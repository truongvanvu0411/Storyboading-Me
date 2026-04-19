import JSZip from 'jszip';
import { StoryboardProject } from '../types';
import { hydrateProject } from './storyboardProject';

export async function exportProjectArchive(project: StoryboardProject): Promise<Blob> {
  const zip = new JSZip();
  const imagesFolder = zip.folder('images');
  const referencesFolder = zip.folder('references');
  if (!imagesFolder || !referencesFolder) {
    throw new Error('Could not create export folders in zip.');
  }

  const projectForExport = JSON.parse(JSON.stringify(project)) as StoryboardProject;

  for (const scene of projectForExport.scenes) {
    if (!scene.imageUrl) {
      continue;
    }

    const { extension, base64Data } = splitDataUrl(scene.imageUrl);
    const filename = `images/${scene.id}.${extension}`;
    imagesFolder.file(filename.replace('images/', ''), base64Data, { base64: true });
    scene.imageUrl = filename;
  }

  if (projectForExport.references.styleReferenceImage) {
    const { extension, base64Data } = splitDataUrl(projectForExport.references.styleReferenceImage);
    const filename = `references/style-reference.${extension}`;
    referencesFolder.file(filename.replace('references/', ''), base64Data, { base64: true });
    projectForExport.references.styleReferenceImage = filename;
  }

  if (projectForExport.references.characterReferenceImage) {
    const { extension, base64Data } = splitDataUrl(projectForExport.references.characterReferenceImage);
    const filename = `references/character-reference.${extension}`;
    referencesFolder.file(filename.replace('references/', ''), base64Data, { base64: true });
    projectForExport.references.characterReferenceImage = filename;
  }

  zip.file('storyboard.json', JSON.stringify(projectForExport, null, 2));
  return zip.generateAsync({ type: 'blob' });
}

export async function importProjectArchive(file: File): Promise<StoryboardProject> {
  const zip = await JSZip.loadAsync(file);
  const storyboardFile = zip.file('storyboard.json');
  if (!storyboardFile) {
    throw new Error('Invalid project file: storyboard.json not found.');
  }

  const content = await storyboardFile.async('string');
  const data = JSON.parse(content);
  const hydratedProject = hydrateProject(data);

  for (const scene of hydratedProject.scenes) {
    if (!scene.imageUrl || !scene.imageUrl.startsWith('images/')) {
      continue;
    }

    const imageFile = zip.file(scene.imageUrl);
    if (!imageFile) {
      continue;
    }

    const base64Data = await imageFile.async('base64');
    const extension = scene.imageUrl.split('.').pop() || 'jpeg';
    scene.imageUrl = `data:image/${extension};base64,${base64Data}`;
  }

  if (hydratedProject.references.styleReferenceImage?.startsWith('references/')) {
    const imageFile = zip.file(hydratedProject.references.styleReferenceImage);
    if (imageFile) {
      const base64Data = await imageFile.async('base64');
      const extension = hydratedProject.references.styleReferenceImage.split('.').pop() || 'png';
      hydratedProject.references.styleReferenceImage = `data:image/${extension};base64,${base64Data}`;
    }
  }

  if (hydratedProject.references.characterReferenceImage?.startsWith('references/')) {
    const imageFile = zip.file(hydratedProject.references.characterReferenceImage);
    if (imageFile) {
      const base64Data = await imageFile.async('base64');
      const extension = hydratedProject.references.characterReferenceImage.split('.').pop() || 'png';
      hydratedProject.references.characterReferenceImage = `data:image/${extension};base64,${base64Data}`;
    }
  }

  return hydratedProject;
}

function splitDataUrl(dataUrl: string): { extension: string; base64Data: string } {
  const [header, base64Data] = dataUrl.split(',');
  if (!header || !base64Data) {
    throw new Error('Invalid image format.');
  }

  const mimeTypeMatch = header.match(/:(.*?);/);
  const extension = mimeTypeMatch?.[1]?.split('/')[1] || 'jpg';
  return { extension, base64Data };
}
