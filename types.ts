export type WorkflowStage = 'intake' | 'visualBible' | 'beatMap' | 'storyboard';
export type CreativeMode = 'Narrative' | 'Performance' | 'Hybrid' | 'Abstract';
export type ContinuityMode = 'Strict Continuity' | 'Balanced Continuity' | 'Expressive Variation';
export type SceneDensity = 'Low' | 'Medium' | 'High';
export type StylizationLevel = 'Realistic' | 'Balanced' | 'Stylized';
export type ContinuityStatus = 'ok' | 'warn' | 'stale';

export interface CreativeIntake {
  lyrics: string;
  concept: string;
  storyIdea: string;
  language: string;
  creativeMode: CreativeMode;
  continuityMode: ContinuityMode;
  sceneDensity: SceneDensity;
  stylization: StylizationLevel;
  audioFileName?: string;
  hasAudio?: boolean;
}

export interface VisualBible {
  creativeIntent: string;
  narrativeMode: string;
  visualThesis: string;
  paletteStrategy: string;
  lightingDoctrine: string;
  cameraDoctrine: string;
  continuityRules: string;
  allowedDisruptionRules: string;
  performanceArc: string;
  referenceSummary: string;
}

export interface BeatMapSection {
  id: string;
  songPart: string;
  timeRange: string;
  lyricsRange: string;
  dramaticFunction: string;
  energyLevel: string;
  visualIntensity: string;
  recommendedSceneCount: number;
  transitionIn: string;
  transitionOut: string;
  continuityPriority: string;
  allowedVariation: string;
}

export interface ContinuityPayload {
  previousSceneId?: string;
  sameLocation: boolean;
  sameLightingFamily: boolean;
  sameLensFamily: boolean;
  sameCharacterState: boolean;
  mustRetain: string[];
  mayChange: string[];
  justifiedShiftReason: string;
}

export interface Scene {
  id: string;
  part: string;
  timecode: string;
  description: string;
  cameraMovement: string;
  assets: string;
  characterExpression: string;
  setting: string;
  lighting: string;
  lyrics: string;
  narrativePurpose: string;
  sceneGoal: string;
  emotion: string;
  shotType: string;
  lensFeel: string;
  framing: string;
  cameraAngle: string;
  transitionIn: string;
  transitionOut: string;
  continuityHold: string;
  changeBeat: string;
  continuityRisk: string;
  continuityStatus: ContinuityStatus;
  continuityWarnings: string[];
  mustRetain: string[];
  mayChange: string[];
  continuityPayload?: ContinuityPayload;
  imageUrl?: string;
  isGeneratingImage?: boolean;
}

export interface ProjectReferences {
  styleReferenceImage: string | null;
  characterReferenceImage: string | null;
}

export interface StoryboardProjectMetadata {
  stage: WorkflowStage;
  lastGeneratedAt: string | null;
  formatVersion: number;
  projectId?: string | null;
  projectName?: string | null;
}

export interface StoryboardProject {
  intake: CreativeIntake;
  visualBible: VisualBible;
  beatMap: BeatMapSection[];
  scenes: Scene[];
  references: ProjectReferences;
  metadata: StoryboardProjectMetadata;
}

export interface LegacyStoryboardExport {
  scenes: Array<Partial<Scene>>;
  styleReferenceImage?: string | null;
}

export interface ContinuityAuditResult {
  scenes: Scene[];
  sequenceWarnings: string[];
}

export type ProjectImageRole = 'scene' | 'styleReference' | 'characterReference';
export type ProjectImageStorageType = 'embeddedDataUrl' | 'externalPath' | 'missing';

export interface ProjectImageMetadata {
  id: string;
  role: ProjectImageRole;
  label: string;
  sceneId?: string;
  scenePart?: string;
  mimeType: string;
  extension: string;
  byteLength: number;
  storageType: ProjectImageStorageType;
  sourcePath: string | null;
}

export interface SavedProjectSummary {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
  stage: WorkflowStage;
  sceneCount: number;
  generatedFrameCount: number;
  referenceCount: number;
  coverImageUrl: string | null;
  conceptSnippet: string;
  imageMetadataCount: number;
  directoryName: string;
}

export interface SavedProjectDocument {
  summary: SavedProjectSummary;
  project: StoryboardProject;
  imageMetadata: ProjectImageMetadata[];
}

export interface ProjectLibraryConnection {
  rootName: string;
  libraryDirectoryName: string;
  displayLabel: string;
}
