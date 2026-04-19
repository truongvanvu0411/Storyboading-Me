import { GoogleGenAI, Modality, Type } from '@google/genai';
import { BeatMapSection, ContinuityAuditResult, ContinuityPayload, CreativeIntake, Scene, StoryboardProject, VisualBible } from '../types';
import { createSceneDraft, deriveContinuityAudit } from '../utils/storyboardProject';

const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
const hasApiKey = Boolean(apiKey);

if (!hasApiKey) {
  console.warn('API_KEY environment variable not set. Generation will use deterministic local fallbacks.');
}

const ai = new GoogleGenAI({ apiKey });

type SceneDraft = Omit<
  Scene,
  'id' | 'imageUrl' | 'isGeneratingImage' | 'continuityStatus' | 'continuityWarnings' | 'mustRetain' | 'mayChange' | 'continuityPayload'
>;

const visualBibleSchema = {
  type: Type.OBJECT,
  properties: {
    creativeIntent: { type: Type.STRING },
    narrativeMode: { type: Type.STRING },
    visualThesis: { type: Type.STRING },
    paletteStrategy: { type: Type.STRING },
    lightingDoctrine: { type: Type.STRING },
    cameraDoctrine: { type: Type.STRING },
    continuityRules: { type: Type.STRING },
    allowedDisruptionRules: { type: Type.STRING },
    performanceArc: { type: Type.STRING },
    referenceSummary: { type: Type.STRING },
  },
  required: [
    'creativeIntent',
    'narrativeMode',
    'visualThesis',
    'paletteStrategy',
    'lightingDoctrine',
    'cameraDoctrine',
    'continuityRules',
    'allowedDisruptionRules',
    'performanceArc',
    'referenceSummary',
  ],
};

const beatMapSchema = {
  type: Type.OBJECT,
  properties: {
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          songPart: { type: Type.STRING },
          timeRange: { type: Type.STRING },
          lyricsRange: { type: Type.STRING },
          dramaticFunction: { type: Type.STRING },
          energyLevel: { type: Type.STRING },
          visualIntensity: { type: Type.STRING },
          recommendedSceneCount: { type: Type.NUMBER },
          transitionIn: { type: Type.STRING },
          transitionOut: { type: Type.STRING },
          continuityPriority: { type: Type.STRING },
          allowedVariation: { type: Type.STRING },
        },
        required: [
          'id',
          'songPart',
          'timeRange',
          'lyricsRange',
          'dramaticFunction',
          'energyLevel',
          'visualIntensity',
          'recommendedSceneCount',
          'transitionIn',
          'transitionOut',
          'continuityPriority',
          'allowedVariation',
        ],
      },
    },
  },
  required: ['sections'],
};

const sceneCardSchema = {
  type: Type.OBJECT,
  properties: {
    scenes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          part: { type: Type.STRING },
          timecode: { type: Type.STRING },
          lyrics: { type: Type.STRING },
          narrativePurpose: { type: Type.STRING },
          sceneGoal: { type: Type.STRING },
          emotion: { type: Type.STRING },
          description: { type: Type.STRING },
          cameraMovement: { type: Type.STRING },
          shotType: { type: Type.STRING },
          lensFeel: { type: Type.STRING },
          framing: { type: Type.STRING },
          cameraAngle: { type: Type.STRING },
          assets: { type: Type.STRING },
          setting: { type: Type.STRING },
          lighting: { type: Type.STRING },
          characterExpression: { type: Type.STRING },
          transitionIn: { type: Type.STRING },
          transitionOut: { type: Type.STRING },
          continuityHold: { type: Type.STRING },
          changeBeat: { type: Type.STRING },
        },
        required: [
          'part',
          'timecode',
          'lyrics',
          'narrativePurpose',
          'sceneGoal',
          'emotion',
          'description',
          'cameraMovement',
          'shotType',
          'lensFeel',
          'framing',
          'cameraAngle',
          'assets',
          'setting',
          'lighting',
          'characterExpression',
          'transitionIn',
          'transitionOut',
          'continuityHold',
          'changeBeat',
        ],
      },
    },
  },
  required: ['scenes'],
};

const continuityAuditSchema = {
  type: Type.OBJECT,
  properties: {
    sequenceWarnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    scenes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          continuityWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
          mustRetain: { type: Type.ARRAY, items: { type: Type.STRING } },
          mayChange: { type: Type.ARRAY, items: { type: Type.STRING } },
          continuityStatus: { type: Type.STRING },
        },
        required: ['continuityWarnings', 'mustRetain', 'mayChange', 'continuityStatus'],
      },
    },
  },
  required: ['sequenceWarnings', 'scenes'],
};

export function normalizeCreativeIntake(input: CreativeIntake): CreativeIntake {
  return {
    ...input,
    lyrics: input.lyrics.trim(),
    concept: input.concept.trim(),
    storyIdea: input.storyIdea.trim(),
    audioFileName: input.audioFileName?.trim() || undefined,
    hasAudio: Boolean(input.hasAudio),
  };
}

export function buildVisualBiblePrompt(intake: CreativeIntake): string {
  return `
You are a seasoned music video director and image director creating a visual bible for a storyboard workflow.

Produce a professional creative blueprint that will later be used to generate a beat map, scene cards, and continuity-aware image prompts.

User intake:
- Language: ${intake.language}
- Creative mode: ${intake.creativeMode}
- Continuity mode: ${intake.continuityMode}
- Scene density: ${intake.sceneDensity}
- Stylization: ${intake.stylization}
- Audio provided: ${intake.hasAudio ? `Yes (${intake.audioFileName || 'audio track attached'})` : 'No'}

Concept:
${intake.concept}

Story idea:
${intake.storyIdea || 'No explicit story idea provided.'}

Lyrics:
${intake.lyrics}

Rules:
- Think like a director building a coherent music-video treatment.
- Define what stays fixed across the whole piece.
- Define what may evolve gradually.
- Define what may only change after a justified disruption.
- Keep the output useful for later scene generation.
- Output all text in ${intake.language}.
- Output strictly valid JSON matching the requested schema.
`.trim();
}

export function buildBeatMapPrompt(intake: CreativeIntake, visualBible: VisualBible): string {
  return `
You are mapping a song into a directorial beat map for storyboard generation.

Creative intake:
${JSON.stringify(intake, null, 2)}

Visual bible:
${JSON.stringify(visualBible, null, 2)}

Rules:
- Break the song into dramatic sections.
- Each section must have a clear function in the emotional arc.
- Prevent every section from feeling equally intense.
- Recommend scene counts based on the requested scene density: ${intake.sceneDensity}.
- Keep continuity aligned with the visual bible.
- Output all text in ${intake.language}.
- Output strictly valid JSON matching the requested schema.
`.trim();
}

export function buildSceneCardsPrompt(intake: CreativeIntake, visualBible: VisualBible, beatMap: BeatMapSection[]): string {
  return `
You are generating professional storyboard scene cards from a beat map.

Creative intake:
${JSON.stringify(intake, null, 2)}

Visual bible:
${JSON.stringify(visualBible, null, 2)}

Beat map:
${JSON.stringify(beatMap, null, 2)}

Rules:
- Generate a coherent sequence of scenes across the whole song.
- Each scene must have a clear narrative purpose and scene goal.
- Preserve continuity by default from one scene to the next.
- Use changeBeat only when a visual or emotional shift is justified.
- Avoid abrupt location, lighting, lens, or emotion shifts unless motivated.
- Use professional but concise directorial language.
- Output all text in ${intake.language}.
- Output strictly valid JSON matching the requested schema.
`.trim();
}

export function buildContinuityAuditPrompt(intake: CreativeIntake, visualBible: VisualBible, scenes: Scene[]): string {
  return `
You are auditing storyboard continuity as a director and continuity supervisor.

Creative intake:
${JSON.stringify(intake, null, 2)}

Visual bible:
${JSON.stringify(visualBible, null, 2)}

Scenes:
${JSON.stringify(
  scenes.map((scene, index) => ({
    sceneNumber: index + 1,
    part: scene.part,
    setting: scene.setting,
    lighting: scene.lighting,
    emotion: scene.emotion,
    shotType: scene.shotType,
    lensFeel: scene.lensFeel,
    transitionIn: scene.transitionIn,
    transitionOut: scene.transitionOut,
    continuityHold: scene.continuityHold,
    changeBeat: scene.changeBeat,
  })),
  null,
  2
)}

Rules:
- Identify continuity issues between adjacent scenes.
- For each scene, return continuity warnings, mustRetain, mayChange, and continuityStatus.
- Keep warnings concrete and production-relevant.
- Output all text in ${intake.language}.
- Output strictly valid JSON matching the requested schema.
`.trim();
}

export function buildSceneImagePrompt(
  scene: Scene,
  project: StoryboardProject,
  continuityPayload: ContinuityPayload,
  manualReferenceSummary: string
): string {
  return `
Create a cinematic storyboard frame for a music video. The image must be 16:9.

GLOBAL LOCKS:
- Visual thesis: ${project.visualBible.visualThesis}
- Palette strategy: ${project.visualBible.paletteStrategy}
- Lighting doctrine: ${project.visualBible.lightingDoctrine}
- Camera doctrine: ${project.visualBible.cameraDoctrine}
- Continuity rules: ${project.visualBible.continuityRules}
- Allowed disruption rules: ${project.visualBible.allowedDisruptionRules}

CURRENT SECTION INTENT:
- Scene part: ${scene.part}
- Narrative purpose: ${scene.narrativePurpose}
- Scene goal: ${scene.sceneGoal}
- Emotion: ${scene.emotion}

CURRENT SCENE DETAILS:
- Description: ${scene.description}
- Setting: ${scene.setting}
- Lighting: ${scene.lighting}
- Camera movement: ${scene.cameraMovement}
- Shot type: ${scene.shotType}
- Lens feel: ${scene.lensFeel}
- Framing: ${scene.framing}
- Camera angle: ${scene.cameraAngle}
- Character expression: ${scene.characterExpression}
- Assets: ${scene.assets}
- Transition in: ${scene.transitionIn}
- Transition out: ${scene.transitionOut}

CONTINUITY PAYLOAD:
- Previous scene id: ${continuityPayload.previousSceneId || 'None'}
- Same location: ${continuityPayload.sameLocation ? 'Yes' : 'No'}
- Same lighting family: ${continuityPayload.sameLightingFamily ? 'Yes' : 'No'}
- Same lens family: ${continuityPayload.sameLensFamily ? 'Yes' : 'No'}
- Same character state: ${continuityPayload.sameCharacterState ? 'Yes' : 'No'}
- Must retain: ${continuityPayload.mustRetain.join(', ') || 'No explicit locks'}
- May change: ${continuityPayload.mayChange.join(', ') || 'No explicit variation notes'}
- Justified shift reason: ${continuityPayload.justifiedShiftReason || 'No justified shift declared'}

REFERENCE CONTEXT:
${manualReferenceSummary}

Rules:
- Respect all global locks.
- Treat mustRetain as hard continuity requirements.
- Treat mayChange as controlled variation only.
- If a shift is not justified, preserve the previous visual language.
- Do not output text, only generate the image.
`.trim();
}

export async function generateVisualBible(intake: CreativeIntake, audioFile: File | null): Promise<VisualBible> {
  if (!hasApiKey) {
    return buildVisualBibleFallback(intake);
  }

  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [{ text: buildVisualBiblePrompt(intake) }];
  if (audioFile) {
    parts.push(await fileToGenerativePart(audioFile));
  }

  return generateStructuredJson<VisualBible>({
    model: 'gemini-2.5-flash',
    parts,
    schema: visualBibleSchema,
  });
}

export async function generateBeatMap(intake: CreativeIntake, visualBible: VisualBible): Promise<BeatMapSection[]> {
  if (!hasApiKey) {
    return buildBeatMapFallback(intake);
  }

  const response = await generateStructuredJson<{ sections: BeatMapSection[] }>({
    model: 'gemini-2.5-flash',
    parts: [{ text: buildBeatMapPrompt(intake, visualBible) }],
    schema: beatMapSchema,
  });

  return response.sections;
}

export async function generateSceneCards(intake: CreativeIntake, visualBible: VisualBible, beatMap: BeatMapSection[]): Promise<Scene[]> {
  if (!hasApiKey) {
    return buildSceneCardsFallback(intake, beatMap);
  }

  const response = await generateStructuredJson<{ scenes: SceneDraft[] }>({
    model: 'gemini-2.5-flash',
    parts: [{ text: buildSceneCardsPrompt(intake, visualBible, beatMap) }],
    schema: sceneCardSchema,
  });

  return response.scenes.map((scene) => hydrateGeneratedScene(scene));
}

export async function auditContinuity(intake: CreativeIntake, visualBible: VisualBible, scenes: Scene[]): Promise<ContinuityAuditResult> {
  const localAudit = deriveContinuityAudit(scenes);

  if (!hasApiKey) {
    return localAudit;
  }

  try {
    const response = await generateStructuredJson<{
      sequenceWarnings: string[];
      scenes: Array<{
        continuityWarnings: string[];
        mustRetain: string[];
        mayChange: string[];
        continuityStatus: string;
      }>;
    }>({
      model: 'gemini-2.5-flash',
      parts: [{ text: buildContinuityAuditPrompt(intake, visualBible, scenes) }],
      schema: continuityAuditSchema,
    });

    const mergedScenes = localAudit.scenes.map((scene, index) => {
      const aiSceneAudit = response.scenes[index];
      if (!aiSceneAudit) {
        return scene;
      }

      const mergedWarnings = Array.from(new Set([...(scene.continuityWarnings || []), ...aiSceneAudit.continuityWarnings]));
      const mustRetain = aiSceneAudit.mustRetain.length > 0 ? aiSceneAudit.mustRetain : scene.mustRetain;
      const mayChange = aiSceneAudit.mayChange.length > 0 ? aiSceneAudit.mayChange : scene.mayChange;

      return {
        ...scene,
        continuityWarnings: mergedWarnings,
        mustRetain,
        mayChange,
        continuityStatus: mergedWarnings.length > 0 ? 'warn' : scene.continuityStatus,
        continuityPayload: {
          ...(scene.continuityPayload || {
            previousSceneId: undefined,
            sameLocation: true,
            sameLightingFamily: true,
            sameLensFamily: true,
            sameCharacterState: true,
            mustRetain: [],
            mayChange: [],
            justifiedShiftReason: '',
          }),
          mustRetain,
          mayChange,
        },
      };
    });

    return {
      scenes: mergedScenes,
      sequenceWarnings: Array.from(new Set([...localAudit.sequenceWarnings, ...response.sequenceWarnings])),
    };
  } catch (error) {
    console.warn('Falling back to local continuity audit after AI audit failure.', error);
    return localAudit;
  }
}

export async function generateSceneImage(
  scene: Scene,
  project: StoryboardProject,
  previousSceneImage: string | null,
  manualReferenceImage: string | null
): Promise<string> {
  const continuityPayload = scene.continuityPayload || {
    previousSceneId: undefined,
    sameLocation: true,
    sameLightingFamily: true,
    sameLensFamily: true,
    sameCharacterState: true,
    mustRetain: scene.mustRetain,
    mayChange: scene.mayChange,
    justifiedShiftReason: scene.changeBeat,
  };

  if (!hasApiKey) {
    throw new Error('GEMINI_API_KEY is required to generate images.');
  }

  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
  const activeReferenceSummary = [
    project.references.styleReferenceImage ? 'Style reference image is attached and should be treated as a hard style anchor.' : '',
    project.references.characterReferenceImage ? 'Character reference image is attached and should be treated as a hard identity anchor.' : '',
    manualReferenceImage
      ? 'A manual scene reference image is attached and overrides automatic continuity image context.'
      : previousSceneImage
        ? 'The previous scene image is attached as default continuity context.'
        : 'No previous scene image is attached.',
  ]
    .filter(Boolean)
    .join('\n');

  parts.push({
    text: buildSceneImagePrompt(scene, project, continuityPayload, activeReferenceSummary),
  });

  if (project.references.styleReferenceImage) {
    parts.push(processBase64Image(project.references.styleReferenceImage));
  }

  if (project.references.characterReferenceImage) {
    parts.push(processBase64Image(project.references.characterReferenceImage));
  }

  if (manualReferenceImage) {
    parts.push(processBase64Image(manualReferenceImage));
  } else if (previousSceneImage) {
    parts.push(processBase64Image(previousSceneImage));
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts },
    config: {
      responseModalities: [Modality.IMAGE],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/jpeg;base64,${part.inlineData.data}`;
    }
  }

  throw new Error('No image data found in the AI response.');
}

async function generateStructuredJson<T>({
  model,
  parts,
  schema,
}: {
  model: string;
  parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }>;
  schema: Record<string, unknown>;
}): Promise<T> {
  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      responseMimeType: 'application/json',
      responseSchema: schema,
    },
  });

  const cleanedText = response.text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleanedText) as T;
}

async function fileToGenerativePart(file: File): Promise<{ inlineData: { data: string; mimeType: string } }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = (reader.result as string).split(',')[1];
      if (!base64Data) {
        reject(new Error('Failed to read file as base64.'));
        return;
      }

      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

function processBase64Image(dataUrl: string): { inlineData: { data: string; mimeType: string } } {
  const [header, base64Data] = dataUrl.split(',');
  if (!header || !base64Data) {
    throw new Error('Invalid image format.');
  }

  const mimeTypeMatch = header.match(/:(.*?);/);
  if (!mimeTypeMatch?.[1]) {
    throw new Error('Could not determine MIME type.');
  }

  return {
    inlineData: {
      data: base64Data,
      mimeType: mimeTypeMatch[1],
    },
  };
}

function hydrateGeneratedScene(scene: SceneDraft): Scene {
  return createSceneDraft({
    ...scene,
    continuityWarnings: [],
    mustRetain: [],
    mayChange: [],
  });
}

function buildVisualBibleFallback(intake: CreativeIntake): VisualBible {
  return {
    creativeIntent: `${intake.creativeMode} music-video treatment grounded in the user's lyrics and concept.`,
    narrativeMode: intake.creativeMode,
    visualThesis: `Build a ${intake.stylization.toLowerCase()} visual world that keeps continuity ${intake.continuityMode.toLowerCase()} while escalating during major song peaks.`,
    paletteStrategy: `Start from the concept mood and keep a controlled palette with selective escalation during chorus moments.`,
    lightingDoctrine: `Maintain a coherent lighting family across adjacent scenes and only shift when the story beat or chorus payoff justifies it.`,
    cameraDoctrine: `Use intentional shot progression with controlled lens changes and avoid random camera-language jumps.`,
    continuityRules: `Preserve character identity, lighting family, palette family, and camera logic by default across scene transitions.`,
    allowedDisruptionRules: `Only allow abrupt changes when the beat map declares a chorus payoff, emotional rupture, fantasy shift, or time/location jump.`,
    performanceArc: `Track the song from setup to escalation to release, matching visual intensity to the emotional curve.`,
    referenceSummary: intake.hasAudio
      ? `Audio is available and should influence pacing, section energy, and transition timing.`
      : `No audio reference is attached, so pacing is inferred from lyrics and concept only.`,
  };
}

function buildBeatMapFallback(intake: CreativeIntake): BeatMapSection[] {
  const sections = ['Intro', 'Verse 1', 'Pre-Chorus', 'Chorus', 'Verse 2', 'Bridge', 'Final Chorus', 'Outro'];
  const densityMap: Record<CreativeIntake['sceneDensity'], number> = {
    Low: 1,
    Medium: 2,
    High: 3,
  };

  return sections.map((section, index) => ({
    id: `section-${index + 1}`,
    songPart: section,
    timeRange: `~${index * 15}s - ~${(index + 1) * 15}s`,
    lyricsRange: `Segment ${index + 1}`,
    dramaticFunction:
      section === 'Chorus' || section === 'Final Chorus' ? 'Deliver emotional payoff and visual elevation.' :
      section === 'Bridge' ? 'Introduce controlled disruption before the final release.' :
      section === 'Intro' ? 'Establish world, tone, and protagonist energy.' :
      'Advance narrative and emotional momentum.',
    energyLevel:
      section.includes('Chorus') ? 'High'
      : section === 'Bridge' ? 'Variable'
      : section === 'Intro' || section === 'Outro' ? 'Low'
      : 'Medium',
    visualIntensity:
      section.includes('Chorus') ? 'High'
      : section === 'Bridge' ? 'Medium-High'
      : 'Medium',
    recommendedSceneCount: densityMap[intake.sceneDensity],
    transitionIn: index === 0 ? 'Cold open' : 'Carry forward established motion',
    transitionOut: section === 'Outro' ? 'Resolve on a final emotional image' : 'Set up the next escalation beat',
    continuityPriority: section.includes('Chorus') ? 'Preserve style while increasing energy' : 'Keep world and camera logic stable',
    allowedVariation: section === 'Bridge' ? 'Controlled stylistic deviation allowed' : 'Variation only through composition and performance emphasis',
  }));
}

function buildSceneCardsFallback(intake: CreativeIntake, beatMap: BeatMapSection[]): Scene[] {
  return beatMap.flatMap((section, sectionIndex) =>
    Array.from({ length: Math.max(section.recommendedSceneCount, 1) }).map((_, sceneOffset) => {
      const sceneNumber = sectionIndex * 10 + sceneOffset + 1;
      return createSceneDraft({
        part: section.songPart,
        timecode: section.timeRange,
        lyrics: section.lyricsRange,
        narrativePurpose: section.dramaticFunction,
        sceneGoal: `Translate ${section.songPart} into a coherent ${intake.creativeMode.toLowerCase()} visual beat.`,
        emotion: section.energyLevel,
        description: `${section.songPart} scene ${sceneOffset + 1}: express the section's emotional turn using controlled continuity and purposeful escalation.`,
        cameraMovement: sceneOffset === 0 ? 'Slow push-in' : 'Lateral tracking move',
        shotType: section.songPart.includes('Chorus') ? 'Wide hero shot' : 'Medium shot',
        lensFeel: section.songPart.includes('Chorus') ? '35mm cinematic breadth' : '50mm natural perspective',
        framing: sceneOffset === 0 ? 'Centered subject with strong negative space' : 'Layered composition with foreground depth',
        cameraAngle: sceneOffset === 0 ? 'Eye-level' : 'Slight low angle',
        assets: intake.concept,
        setting: `Primary performance environment evolving from ${section.songPart.toLowerCase()}.`,
        lighting: section.songPart.includes('Chorus') ? 'Elevated contrast with controlled highlights' : 'Consistent atmospheric motivated lighting',
        characterExpression: section.songPart.includes('Chorus') ? 'Release and conviction' : 'Focused emotional restraint',
        transitionIn: section.transitionIn,
        transitionOut: section.transitionOut,
        continuityHold: sceneOffset === 0 ? 'Maintain character identity, palette family, and world texture' : 'Keep previous location and visual rhythm',
        changeBeat: section.allowedVariation,
      });
    })
  );
}
