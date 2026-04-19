import {
  BeatMapSection,
  ContinuityAuditResult,
  ContinuityPayload,
  ContinuityStatus,
  CreativeIntake,
  Scene,
  StoryboardProject,
  VisualBible,
} from '../types';

export const PROJECT_FORMAT_VERSION = 2;

export const DEFAULT_INTAKE: CreativeIntake = {
  lyrics: '',
  concept: '',
  storyIdea: '',
  language: 'Vietnamese',
  creativeMode: 'Hybrid',
  continuityMode: 'Balanced Continuity',
  sceneDensity: 'Medium',
  stylization: 'Balanced',
  hasAudio: false,
};

export const DEFAULT_VISUAL_BIBLE: VisualBible = {
  creativeIntent: '',
  narrativeMode: 'Hybrid',
  visualThesis: '',
  paletteStrategy: '',
  lightingDoctrine: '',
  cameraDoctrine: '',
  continuityRules: '',
  allowedDisruptionRules: '',
  performanceArc: '',
  referenceSummary: '',
};

export const CONTINUITY_IMPACT_FIELDS: Array<keyof Scene> = [
  'setting',
  'lighting',
  'emotion',
  'shotType',
  'lensFeel',
  'transitionIn',
  'transitionOut',
  'continuityHold',
  'changeBeat',
];

const sceneFieldDefaults: Omit<Scene, 'id'> = {
  part: 'New Scene',
  timecode: '0:00 - 0:00',
  description: '',
  cameraMovement: '',
  assets: '',
  characterExpression: '',
  setting: '',
  lighting: '',
  lyrics: '',
  narrativePurpose: '',
  sceneGoal: '',
  emotion: '',
  shotType: 'Medium shot',
  lensFeel: '50mm natural perspective',
  framing: 'Centered subject',
  cameraAngle: 'Eye-level',
  transitionIn: 'Straight cut',
  transitionOut: 'Straight cut',
  continuityHold: '',
  changeBeat: '',
  continuityRisk: 'Low',
  continuityStatus: 'ok',
  continuityWarnings: [],
  mustRetain: [],
  mayChange: [],
  continuityPayload: undefined,
  imageUrl: undefined,
  isGeneratingImage: false,
};

export function createSceneDraft(overrides: Partial<Scene> = {}): Scene {
  return {
    id: overrides.id || self.crypto.randomUUID(),
    ...sceneFieldDefaults,
    ...overrides,
    continuityWarnings: overrides.continuityWarnings || [],
    mustRetain: overrides.mustRetain || [],
    mayChange: overrides.mayChange || [],
  };
}

export function createEmptyProject(): StoryboardProject {
  return {
    intake: { ...DEFAULT_INTAKE },
    visualBible: { ...DEFAULT_VISUAL_BIBLE },
    beatMap: [],
    scenes: [],
    references: {
      styleReferenceImage: null,
      characterReferenceImage: null,
    },
    metadata: {
      stage: 'intake',
      lastGeneratedAt: null,
      formatVersion: PROJECT_FORMAT_VERSION,
      projectId: null,
      projectName: null,
    },
  };
}

export function hydrateScene(input: Partial<Scene>, fallbackIndex = 0): Scene {
  return createSceneDraft({
    ...input,
    id: input.id || `scene-${fallbackIndex + 1}`,
    part: input.part || `Scene ${fallbackIndex + 1}`,
    timecode: input.timecode || '0:00 - 0:00',
    description: input.description || '',
    continuityStatus: (input.continuityStatus as ContinuityStatus) || 'ok',
  });
}

export function hydrateBeatMapSection(input: Partial<BeatMapSection>, fallbackIndex = 0): BeatMapSection {
  return {
    id: input.id || `section-${fallbackIndex + 1}`,
    songPart: input.songPart || `Section ${fallbackIndex + 1}`,
    timeRange: input.timeRange || '',
    lyricsRange: input.lyricsRange || '',
    dramaticFunction: input.dramaticFunction || '',
    energyLevel: input.energyLevel || 'Medium',
    visualIntensity: input.visualIntensity || 'Medium',
    recommendedSceneCount: typeof input.recommendedSceneCount === 'number' ? input.recommendedSceneCount : 2,
    transitionIn: input.transitionIn || 'Straight cut',
    transitionOut: input.transitionOut || 'Straight cut',
    continuityPriority: input.continuityPriority || 'Preserve visual identity',
    allowedVariation: input.allowedVariation || 'Controlled variation only',
  };
}

function isLegacyProject(input: unknown): input is { scenes: Array<Partial<Scene>>; styleReferenceImage?: string | null } {
  return Boolean(input && typeof input === 'object' && Array.isArray((input as { scenes?: unknown[] }).scenes));
}

export function hydrateProject(input: unknown): StoryboardProject {
  const emptyProject = createEmptyProject();

  if (!isLegacyProject(input)) {
    return emptyProject;
  }

  const projectLike = input as Partial<StoryboardProject> & { scenes: Array<Partial<Scene>>; styleReferenceImage?: string | null };
  const hydratedScenes = projectLike.scenes.map((scene, index) => hydrateScene(scene, index));

  const hydratedProject: StoryboardProject = {
    intake: {
      ...DEFAULT_INTAKE,
      ...(projectLike.intake || {}),
    },
    visualBible: {
      ...DEFAULT_VISUAL_BIBLE,
      ...(projectLike.visualBible || {}),
    },
    beatMap: Array.isArray(projectLike.beatMap) ? projectLike.beatMap.map((section, index) => hydrateBeatMapSection(section, index)) : [],
    scenes: hydratedScenes,
    references: {
      styleReferenceImage: projectLike.references?.styleReferenceImage ?? projectLike.styleReferenceImage ?? null,
      characterReferenceImage: projectLike.references?.characterReferenceImage ?? null,
    },
    metadata: {
      stage: projectLike.metadata?.stage || (hydratedScenes.length > 0 ? 'storyboard' : 'intake'),
      lastGeneratedAt: projectLike.metadata?.lastGeneratedAt || null,
      formatVersion: projectLike.metadata?.formatVersion || PROJECT_FORMAT_VERSION,
      projectId: projectLike.metadata?.projectId || null,
      projectName: projectLike.metadata?.projectName || null,
    },
  };

  return deriveContinuityAudit(hydratedProject.scenes).scenes.length > 0
    ? {
        ...hydratedProject,
        scenes: deriveContinuityAudit(hydratedProject.scenes).scenes,
      }
    : hydratedProject;
}

export function buildContinuityPayload(previousScene: Scene | null, scene: Scene): ContinuityPayload {
  if (!previousScene) {
    return {
      previousSceneId: undefined,
      sameLocation: true,
      sameLightingFamily: true,
      sameLensFamily: true,
      sameCharacterState: true,
      mustRetain: scene.mustRetain,
      mayChange: scene.mayChange,
      justifiedShiftReason: scene.changeBeat,
    };
  }

  const sameLocation = normalizeText(previousScene.setting) === normalizeText(scene.setting);
  const sameLightingFamily = normalizeText(previousScene.lighting) === normalizeText(scene.lighting);
  const sameLensFamily = normalizeText(previousScene.lensFeel) === normalizeText(scene.lensFeel);
  const sameCharacterState = normalizeText(previousScene.emotion) === normalizeText(scene.emotion);

  return {
    previousSceneId: previousScene.id,
    sameLocation,
    sameLightingFamily,
    sameLensFamily,
    sameCharacterState,
    mustRetain: scene.mustRetain,
    mayChange: scene.mayChange,
    justifiedShiftReason: scene.changeBeat,
  };
}

export function deriveContinuityAudit(scenes: Scene[]): ContinuityAuditResult {
  const sequenceWarnings: string[] = [];

  const auditedScenes = scenes.map((scene, index) => {
    const previousScene = index > 0 ? scenes[index - 1] : null;
    const warnings: string[] = [];
    const mustRetain = parseInstructionList(scene.continuityHold);
    const mayChange = parseInstructionList(scene.changeBeat);

    if (previousScene) {
      if (
        previousScene.setting &&
        scene.setting &&
        normalizeText(previousScene.setting) !== normalizeText(scene.setting) &&
        !scene.transitionIn &&
        !scene.changeBeat
      ) {
        warnings.push('Location shifts abruptly without a transition cue or change beat.');
      }

      if (
        previousScene.lighting &&
        scene.lighting &&
        normalizeText(previousScene.lighting) !== normalizeText(scene.lighting) &&
        !scene.transitionIn &&
        !scene.changeBeat
      ) {
        warnings.push('Lighting changes abruptly without justification.');
      }

      if (
        previousScene.lensFeel &&
        scene.lensFeel &&
        normalizeText(previousScene.lensFeel) !== normalizeText(scene.lensFeel) &&
        !scene.changeBeat
      ) {
        warnings.push('Lens language changes abruptly; verify visual continuity.');
      }

      if (
        previousScene.emotion &&
        scene.emotion &&
        normalizeText(previousScene.emotion) !== normalizeText(scene.emotion) &&
        !scene.changeBeat &&
        !scene.transitionIn
      ) {
        warnings.push('Emotional jump may feel abrupt without a motivating transition.');
      }
    }

    const continuityStatus: ContinuityStatus = warnings.length > 0 ? 'warn' : scene.continuityStatus === 'stale' ? 'stale' : 'ok';
    const continuityRisk =
      continuityStatus === 'warn' ? 'High'
      : scene.changeBeat ? 'Medium'
      : 'Low';

    const payload = buildContinuityPayload(previousScene, {
      ...scene,
      mustRetain,
      mayChange,
    });

    return {
      ...scene,
      mustRetain,
      mayChange,
      continuityWarnings: warnings,
      continuityStatus,
      continuityRisk,
      continuityPayload: payload,
    };
  });

  auditedScenes.forEach((scene, index) => {
    if (scene.continuityWarnings.length > 0) {
      sequenceWarnings.push(`Scene ${index + 1}: ${scene.continuityWarnings[0]}`);
    }
  });

  return {
    scenes: auditedScenes,
    sequenceWarnings,
  };
}

export function markContinuityStale(scenes: Scene[], startIndex: number): Scene[] {
  return scenes.map((scene, index) => {
    if (index < startIndex) {
      return scene;
    }

    return {
      ...scene,
      continuityStatus: 'stale',
      continuityWarnings: ['Continuity needs recompute after an upstream edit.'],
    };
  });
}

export function isContinuityImpactField(field: keyof Scene): boolean {
  return CONTINUITY_IMPACT_FIELDS.includes(field);
}

export function getManualReferenceSceneIndex(description: string, currentIndex: number, totalScenes: number): number | null {
  const match = description.match(/@(?:Scene\s*)?(\d+)/i);
  if (!match) {
    return null;
  }

  const refSceneIndex = parseInt(match[1], 10) - 1;
  if (Number.isNaN(refSceneIndex) || refSceneIndex < 0 || refSceneIndex >= totalScenes || refSceneIndex === currentIndex) {
    return null;
  }

  return refSceneIndex;
}

function parseInstructionList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}
