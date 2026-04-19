import { ProjectImageMetadata, ProjectLibraryConnection, SavedProjectDocument, SavedProjectSummary, StoryboardProject } from '../types';

const LIBRARY_DIRECTORY_NAME = 'storyboard-projects';
const INDEX_FILENAME = 'index.json';
const HANDLE_DB_NAME = 'storyboard-project-library-handles';
const HANDLE_STORE_NAME = 'handles';
const ROOT_HANDLE_KEY = 'root-directory-handle';

type WindowWithDirectoryPicker = Window & typeof globalThis & {
  showDirectoryPicker?: (options?: { mode?: 'readwrite' | 'read' }) => Promise<FileSystemDirectoryHandle>;
};

type FileSystemPermissionMode = 'read' | 'readwrite';
type FileSystemPermissionState = 'granted' | 'denied' | 'prompt';

type PermissionCapableHandle = FileSystemDirectoryHandle & {
  queryPermission?: (descriptor?: { mode?: FileSystemPermissionMode }) => Promise<FileSystemPermissionState>;
  requestPermission?: (descriptor?: { mode?: FileSystemPermissionMode }) => Promise<FileSystemPermissionState>;
  removeEntry?: (name: string, options?: { recursive?: boolean }) => Promise<void>;
};

interface SaveProjectOptions {
  name?: string;
  existingId?: string | null;
  promptForDirectory?: boolean;
}

interface SaveProjectResult {
  document: SavedProjectDocument;
  summaries: SavedProjectSummary[];
  connection: ProjectLibraryConnection;
}

let cachedRootHandle: FileSystemDirectoryHandle | null = null;

export async function connectProjectLibraryRoot(): Promise<ProjectLibraryConnection> {
  const pickerWindow = window as WindowWithDirectoryPicker;
  if (!supportsProjectFolderExport() || !pickerWindow.showDirectoryPicker) {
    throw new Error('Project folder saving is not supported in this browser.');
  }

  const rootHandle = await pickerWindow.showDirectoryPicker({ mode: 'readwrite' });
  cachedRootHandle = rootHandle;
  await persistRootHandle(rootHandle);

  const libraryHandle = await ensureLibraryDirectory(rootHandle);
  await ensureIndexFile(libraryHandle);

  return buildConnection(rootHandle);
}

export async function getProjectLibraryConnection(): Promise<ProjectLibraryConnection | null> {
  const rootHandle = await resolveRootHandle(false);
  if (!rootHandle) {
    return null;
  }

  return buildConnection(rootHandle);
}

export async function listSavedProjects(): Promise<SavedProjectSummary[]> {
  const libraryHandle = await resolveLibraryDirectory(false);
  if (!libraryHandle) {
    return [];
  }

  const summaries = await readJsonFile<SavedProjectSummary[]>(libraryHandle, INDEX_FILENAME, []);
  return [...summaries].map(normalizeSummary).sort(sortProjectSummaries);
}

export async function loadSavedProject(id: string): Promise<SavedProjectDocument | null> {
  const libraryHandle = await resolveLibraryDirectory(false);
  if (!libraryHandle) {
    return null;
  }

  const summaries = await readJsonFile<SavedProjectSummary[]>(libraryHandle, INDEX_FILENAME, []);
  const summary = summaries.map(normalizeSummary).find((item) => item.id === id);
  if (!summary) {
    return null;
  }

  try {
    const projectDirectoryHandle = await libraryHandle.getDirectoryHandle(summary.directoryName, { create: false });
    const project = await readJsonFile<StoryboardProject | null>(projectDirectoryHandle, 'project.json', null);
    const summaryFromDisk = await readJsonFile<SavedProjectSummary | null>(projectDirectoryHandle, 'project-summary.json', null);
    const imageMetadata = await readJsonFile<ProjectImageMetadata[]>(projectDirectoryHandle, 'image-metadata.json', []);

    if (!project) {
      return null;
    }

    const normalizedSummary = normalizeSummary(summaryFromDisk || summary);

    return {
      summary: normalizedSummary,
      project: {
        ...project,
        metadata: {
          ...project.metadata,
          projectId: project.metadata.projectId ?? normalizedSummary.id,
          projectName: project.metadata.projectName ?? normalizedSummary.name,
        },
      },
      imageMetadata,
    };
  } catch {
    return null;
  }
}

export async function saveProjectToLibrary(project: StoryboardProject, options: SaveProjectOptions = {}): Promise<SaveProjectResult> {
  let rootHandle = await resolveRootHandle(false);
  if (!rootHandle && (options.promptForDirectory ?? true)) {
    const connection = await connectProjectLibraryRoot();
    rootHandle = await resolveRootHandle(false);
    if (!rootHandle) {
      throw new Error(`Connected "${connection.displayLabel}" but could not access the project folder.`);
    }
  }

  if (!rootHandle) {
    throw new Error('Choose a project folder before saving.');
  }

  const libraryHandle = await ensureLibraryDirectory(rootHandle);
  const existingDocument = options.existingId ? await loadSavedProject(options.existingId) : null;
  const id = existingDocument?.summary.id || options.existingId || self.crypto.randomUUID();
  const now = new Date().toISOString();
  const name = sanitizeProjectName(options.name || project.metadata.projectName || deriveProjectName(project));
  const slug = slugify(name);
  const directoryName = existingDocument?.summary.directoryName || `${slug}-${id.slice(0, 8)}`;
  const imageMetadata = buildProjectImageMetadata(project, directoryName);
  const projectForStorage = structuredClone(project);

  projectForStorage.metadata = {
    ...projectForStorage.metadata,
    projectId: id,
    projectName: name,
  };

  const summary: SavedProjectSummary = {
    id,
    name,
    slug,
    createdAt: existingDocument?.summary.createdAt || now,
    updatedAt: now,
    isFavorite: existingDocument?.summary.isFavorite || false,
    stage: projectForStorage.metadata.stage,
    sceneCount: projectForStorage.scenes.length,
    generatedFrameCount: projectForStorage.scenes.filter((scene) => Boolean(scene.imageUrl)).length,
    referenceCount: [projectForStorage.references.styleReferenceImage, projectForStorage.references.characterReferenceImage].filter(Boolean).length,
    coverImageUrl: buildSummaryCoverImage(projectForStorage),
    conceptSnippet: buildConceptSnippet(projectForStorage),
    imageMetadataCount: imageMetadata.length,
    directoryName,
  };

  const document: SavedProjectDocument = {
    summary,
    project: projectForStorage,
    imageMetadata,
  };

  await persistDocument(libraryHandle, document);
  const summaries = await listSavedProjects();

  return {
    document,
    summaries,
    connection: buildConnection(rootHandle),
  };
}

export async function deleteSavedProject(id: string): Promise<SavedProjectSummary[]> {
  const rootHandle = await resolveRootHandle(false);
  const libraryHandle = await resolveLibraryDirectory(false);
  if (!rootHandle || !libraryHandle) {
    return [];
  }

  const document = await loadSavedProject(id);
  if (!document) {
    return listSavedProjects();
  }

  const nextSummaries = (await listSavedProjects()).filter((summary) => summary.id !== id);
  await writeJsonFile(libraryHandle, INDEX_FILENAME, nextSummaries);

  const permissionCapableRoot = rootHandle as PermissionCapableHandle;
  if (permissionCapableRoot.removeEntry) {
    try {
      await permissionCapableRoot.removeEntry(document.summary.directoryName, { recursive: true });
    } catch {
      // Ignore directory cleanup issues after the library index has already been updated.
    }
  }

  return nextSummaries;
}

export async function renameSavedProject(id: string, nextName: string): Promise<SavedProjectDocument | null> {
  const libraryHandle = await resolveLibraryDirectory(false);
  const document = await loadSavedProject(id);
  if (!libraryHandle || !document) {
    return null;
  }

  const name = sanitizeProjectName(nextName);
  const updatedDocument: SavedProjectDocument = {
    ...document,
    summary: {
      ...document.summary,
      name,
      slug: slugify(name),
      updatedAt: new Date().toISOString(),
    },
    project: {
      ...document.project,
      metadata: {
        ...document.project.metadata,
        projectName: name,
      },
    },
  };

  await persistDocument(libraryHandle, updatedDocument);
  return updatedDocument;
}

export async function toggleSavedProjectFavorite(id: string): Promise<SavedProjectDocument | null> {
  const libraryHandle = await resolveLibraryDirectory(false);
  const document = await loadSavedProject(id);
  if (!libraryHandle || !document) {
    return null;
  }

  const updatedDocument: SavedProjectDocument = {
    ...document,
    summary: {
      ...document.summary,
      isFavorite: !document.summary.isFavorite,
      updatedAt: new Date().toISOString(),
    },
  };

  await persistDocument(libraryHandle, updatedDocument);
  return updatedDocument;
}

export async function saveProjectDocumentToFolder(document: SavedProjectDocument): Promise<string> {
  const rootHandle = await pickProjectRootDirectory();
  const projectDirectoryHandle = await rootHandle.getDirectoryHandle(document.summary.directoryName, { create: true });

  await writeJsonFile(projectDirectoryHandle, 'project.json', document.project);
  await writeJsonFile(projectDirectoryHandle, 'project-summary.json', document.summary);
  await writeJsonFile(projectDirectoryHandle, 'image-metadata.json', document.imageMetadata);

  return document.summary.directoryName;
}

export function supportsProjectFolderExport(): boolean {
  const pickerWindow = window as WindowWithDirectoryPicker;
  return typeof window !== 'undefined' && typeof pickerWindow.showDirectoryPicker === 'function';
}

export function deriveProjectName(project: StoryboardProject): string {
  const concept = project.intake.concept.trim();
  const firstConceptLine = concept.split('\n')[0]?.trim();
  if (firstConceptLine) {
    return firstConceptLine.slice(0, 48);
  }

  const firstScenePart = project.scenes[0]?.part?.trim();
  if (firstScenePart) {
    return `${firstScenePart} Storyboard`;
  }

  return `Storyboard Project ${new Date().toISOString().slice(0, 10)}`;
}

export function resetProjectLibraryForTests(): void {
  cachedRootHandle = null;
}

function buildProjectImageMetadata(project: StoryboardProject, directoryName: string): ProjectImageMetadata[] {
  const metadata: ProjectImageMetadata[] = [];

  project.scenes.forEach((scene, index) => {
    metadata.push(
      buildSingleImageMetadata({
        id: `scene-image-${scene.id}`,
        label: `${scene.part || `Scene ${index + 1}`} Render`,
        role: 'scene',
        source: scene.imageUrl || null,
        sceneId: scene.id,
        scenePart: scene.part,
        fallbackExtension: 'png',
        directoryName,
      })
    );
  });

  metadata.push(
    buildSingleImageMetadata({
      id: 'style-reference-image',
      label: 'Style Reference',
      role: 'styleReference',
      source: project.references.styleReferenceImage,
      fallbackExtension: 'png',
      directoryName,
    })
  );

  metadata.push(
    buildSingleImageMetadata({
      id: 'character-reference-image',
      label: 'Character Reference',
      role: 'characterReference',
      source: project.references.characterReferenceImage,
      fallbackExtension: 'png',
      directoryName,
    })
  );

  return metadata.filter((item) => item.storageType !== 'missing');
}

function buildSingleImageMetadata({
  id,
  label,
  role,
  source,
  sceneId,
  scenePart,
  fallbackExtension,
  directoryName,
}: {
  id: string;
  label: string;
  role: ProjectImageMetadata['role'];
  source: string | null;
  sceneId?: string;
  scenePart?: string;
  fallbackExtension: string;
  directoryName: string;
}): ProjectImageMetadata {
  if (!source) {
    return {
      id,
      label,
      role,
      sceneId,
      scenePart,
      mimeType: 'unknown',
      extension: fallbackExtension,
      byteLength: 0,
      storageType: 'missing',
      sourcePath: null,
    };
  }

  if (source.startsWith('data:')) {
    const { mimeType, extension, byteLength } = parseDataUrlMetadata(source, fallbackExtension);
    return {
      id,
      label,
      role,
      sceneId,
      scenePart,
      mimeType,
      extension,
      byteLength,
      storageType: 'embeddedDataUrl',
      sourcePath: `${LIBRARY_DIRECTORY_NAME}/${directoryName}/${id}.${extension}`,
    };
  }

  return {
    id,
    label,
    role,
    sceneId,
    scenePart,
    mimeType: inferMimeTypeFromPath(source),
    extension: inferExtensionFromPath(source, fallbackExtension),
    byteLength: 0,
    storageType: 'externalPath',
    sourcePath: source,
  };
}

function parseDataUrlMetadata(dataUrl: string, fallbackExtension: string): { mimeType: string; extension: string; byteLength: number } {
  const [header, base64Data = ''] = dataUrl.split(',');
  const mimeType = header.match(/data:(.*?);base64/i)?.[1] || `image/${fallbackExtension}`;
  const extension = mimeType.split('/')[1] || fallbackExtension;
  return {
    mimeType,
    extension,
    byteLength: calculateBase64ByteLength(base64Data),
  };
}

function calculateBase64ByteLength(base64Data: string): number {
  if (!base64Data) {
    return 0;
  }

  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64Data.length * 3) / 4) - padding);
}

function inferMimeTypeFromPath(path: string): string {
  const extension = inferExtensionFromPath(path, 'png');
  return `image/${extension}`;
}

function inferExtensionFromPath(path: string, fallbackExtension: string): string {
  return path.split('.').pop()?.toLowerCase() || fallbackExtension;
}

function sanitizeProjectName(value: string): string {
  const normalized = value.trim().replace(/\s+/g, ' ');
  return normalized || 'Untitled Storyboard Project';
}

function buildConceptSnippet(project: StoryboardProject): string {
  const concept = project.intake.concept.trim();
  if (concept) {
    return concept.length > 120 ? `${concept.slice(0, 117)}...` : concept;
  }

  return project.visualBible.visualThesis || 'No concept summary yet.';
}

function buildSummaryCoverImage(project: StoryboardProject): string | null {
  const sceneCover = project.scenes.find((scene) => scene.imageUrl && !scene.imageUrl.startsWith('data:'))?.imageUrl;
  if (sceneCover) {
    return sceneCover;
  }

  const referenceCover = [project.references.styleReferenceImage, project.references.characterReferenceImage].find(
    (source) => Boolean(source) && !source?.startsWith('data:')
  );

  return referenceCover || null;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'storyboard-project'
  );
}

function upsertSummary(items: SavedProjectSummary[], nextItem: SavedProjectSummary): SavedProjectSummary[] {
  const withoutCurrent = items.filter((item) => item.id !== nextItem.id);
  return [normalizeSummary(nextItem), ...withoutCurrent.map(normalizeSummary)].sort(sortProjectSummaries);
}

async function resolveLibraryDirectory(requestPermission: boolean): Promise<FileSystemDirectoryHandle | null> {
  const rootHandle = await resolveRootHandle(requestPermission);
  if (!rootHandle) {
    return null;
  }

  return ensureLibraryDirectory(rootHandle);
}

async function resolveRootHandle(requestPermission: boolean): Promise<FileSystemDirectoryHandle | null> {
  if (cachedRootHandle) {
    const permissionGranted = await hasDirectoryPermission(cachedRootHandle, requestPermission);
    if (permissionGranted) {
      return cachedRootHandle;
    }
  }

  const storedHandle = await readPersistedRootHandle();
  if (!storedHandle) {
    return null;
  }

  const permissionGranted = await hasDirectoryPermission(storedHandle, requestPermission);
  if (!permissionGranted) {
    return null;
  }

  cachedRootHandle = storedHandle;
  return storedHandle;
}

async function hasDirectoryPermission(handle: FileSystemDirectoryHandle, requestPermission: boolean): Promise<boolean> {
  const permissionCapableHandle = handle as PermissionCapableHandle;

  if (!permissionCapableHandle.queryPermission) {
    return true;
  }

  const currentPermission = await permissionCapableHandle.queryPermission({ mode: 'readwrite' });
  if (currentPermission === 'granted') {
    return true;
  }

  if (!requestPermission || !permissionCapableHandle.requestPermission) {
    return false;
  }

  const requestedPermission = await permissionCapableHandle.requestPermission({ mode: 'readwrite' });
  return requestedPermission === 'granted';
}

async function persistDocument(libraryHandle: FileSystemDirectoryHandle, document: SavedProjectDocument): Promise<void> {
  const projectDirectoryHandle = await libraryHandle.getDirectoryHandle(document.summary.directoryName, { create: true });

  await writeJsonFile(projectDirectoryHandle, 'project.json', document.project);
  await writeJsonFile(projectDirectoryHandle, 'project-summary.json', document.summary);
  await writeJsonFile(projectDirectoryHandle, 'image-metadata.json', document.imageMetadata);

  const nextSummaries = upsertSummary(await readJsonFile<SavedProjectSummary[]>(libraryHandle, INDEX_FILENAME, []), document.summary);
  await writeJsonFile(libraryHandle, INDEX_FILENAME, nextSummaries);
}

async function ensureLibraryDirectory(rootHandle: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle> {
  return rootHandle.getDirectoryHandle(LIBRARY_DIRECTORY_NAME, { create: true });
}

async function ensureIndexFile(libraryHandle: FileSystemDirectoryHandle): Promise<void> {
  const existing = await readJsonFile<SavedProjectSummary[] | null>(libraryHandle, INDEX_FILENAME, null);
  if (!existing) {
    await writeJsonFile(libraryHandle, INDEX_FILENAME, []);
  }
}

async function pickProjectRootDirectory(): Promise<FileSystemDirectoryHandle> {
  const pickerWindow = window as WindowWithDirectoryPicker;
  if (!supportsProjectFolderExport() || !pickerWindow.showDirectoryPicker) {
    throw new Error('Project folder saving is not supported in this browser.');
  }

  return pickerWindow.showDirectoryPicker({ mode: 'readwrite' });
}

async function readJsonFile<T>(directoryHandle: FileSystemDirectoryHandle, filename: string, fallback: T): Promise<T> {
  try {
    const fileHandle = await directoryHandle.getFileHandle(filename, { create: false });
    const file = await fileHandle.getFile();
    const raw = await file.text();
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJsonFile(directoryHandle: FileSystemDirectoryHandle, filename: string, payload: unknown): Promise<void> {
  const fileHandle = await directoryHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(JSON.stringify(payload, null, 2));
  await writable.close();
}

function normalizeSummary(summary: SavedProjectSummary): SavedProjectSummary {
  return {
    ...summary,
    isFavorite: summary.isFavorite ?? false,
    coverImageUrl: summary.coverImageUrl ?? null,
  };
}

function sortProjectSummaries(a: SavedProjectSummary, b: SavedProjectSummary): number {
  if (a.isFavorite !== b.isFavorite) {
    return a.isFavorite ? -1 : 1;
  }

  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

function buildConnection(rootHandle: FileSystemDirectoryHandle): ProjectLibraryConnection {
  return {
    rootName: rootHandle.name,
    libraryDirectoryName: LIBRARY_DIRECTORY_NAME,
    displayLabel: `${rootHandle.name}/${LIBRARY_DIRECTORY_NAME}`,
  };
}

async function persistRootHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  try {
    const db = await openHandleDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(HANDLE_STORE_NAME, 'readwrite');
      const store = transaction.objectStore(HANDLE_STORE_NAME);
      const request = store.put(handle, ROOT_HANDLE_KEY);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
    db.close();
  } catch {
    // Handle persistence is best-effort; the in-memory cache still supports the current session.
  }
}

async function readPersistedRootHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openHandleDatabase();
    const handle = await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const transaction = db.transaction(HANDLE_STORE_NAME, 'readonly');
      const store = transaction.objectStore(HANDLE_STORE_NAME);
      const request = store.get(ROOT_HANDLE_KEY);
      request.onsuccess = () => resolve((request.result as FileSystemDirectoryHandle | undefined) || null);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
}

async function openHandleDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is unavailable.');
  }

  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(HANDLE_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE_NAME)) {
        db.createObjectStore(HANDLE_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
