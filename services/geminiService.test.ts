import { describe, expect, it } from 'vitest';
import { buildContinuityAuditPrompt, buildSceneImagePrompt, buildVisualBiblePrompt } from './geminiService';
import { createEmptyProject, createSceneDraft } from '../utils/storyboardProject';

describe('gemini prompt builders', () => {
  it('includes directorial intake context in the visual bible prompt', () => {
    const prompt = buildVisualBiblePrompt({
      lyrics: 'hello world',
      concept: 'neon heartbreak',
      storyIdea: 'a lonely drive through the city',
      language: 'English',
      creativeMode: 'Hybrid',
      continuityMode: 'Balanced Continuity',
      sceneDensity: 'Medium',
      stylization: 'Balanced',
      hasAudio: true,
      audioFileName: 'song.wav',
    });

    expect(prompt).toContain('Continuity mode');
    expect(prompt).toContain('neon heartbreak');
    expect(prompt).toContain('song.wav');
  });

  it('includes global locks and continuity payload in the scene image prompt', () => {
    const project = createEmptyProject();
    project.visualBible.visualThesis = 'Keep the world cold and reflective.';
    project.visualBible.paletteStrategy = 'Blue and silver with selective amber highlights.';
    project.visualBible.lightingDoctrine = 'Motivated practical lights only.';
    project.visualBible.cameraDoctrine = 'Controlled handheld with occasional push-ins.';
    project.visualBible.continuityRules = 'Preserve palette and character identity.';
    project.visualBible.allowedDisruptionRules = 'Only break at chorus payoff.';

    const scene = createSceneDraft({
      narrativePurpose: 'Escalate tension',
      sceneGoal: 'Push the character toward the chorus',
      emotion: 'Anxious',
      description: 'The singer leans into a windshield reflection.',
      setting: 'Rainy street',
      lighting: 'Cold blue streetlight',
      shotType: 'Close-up',
      lensFeel: '50mm natural perspective',
      framing: 'Tight off-center portrait',
      cameraAngle: 'Eye-level',
      continuityHold: 'keep the blue palette, preserve jacket silhouette',
      changeBeat: 'allow stronger rain streaks and denser reflections',
      mustRetain: ['blue palette', 'jacket silhouette'],
      mayChange: ['rain density'],
    });

    const prompt = buildSceneImagePrompt(
      scene,
      project,
      {
        previousSceneId: 'scene-1',
        sameLocation: true,
        sameLightingFamily: true,
        sameLensFamily: true,
        sameCharacterState: false,
        mustRetain: ['blue palette', 'jacket silhouette'],
        mayChange: ['rain density'],
        justifiedShiftReason: 'chorus payoff',
      },
      'Manual reference image is attached.'
    );

    expect(prompt).toContain('GLOBAL LOCKS');
    expect(prompt).toContain('blue palette');
    expect(prompt).toContain('chorus payoff');
    expect(prompt).toContain('Manual reference image is attached.');
  });

  it('includes scene sequence details in the continuity audit prompt', () => {
    const scene = createSceneDraft({
      id: 'scene-1',
      setting: 'Bedroom',
      lighting: 'Warm practicals',
      emotion: 'Low',
    });

    const prompt = buildContinuityAuditPrompt(
      {
        lyrics: 'line 1',
        concept: 'dream pop intimacy',
        storyIdea: '',
        language: 'English',
        creativeMode: 'Hybrid',
        continuityMode: 'Balanced Continuity',
        sceneDensity: 'Medium',
        stylization: 'Balanced',
      },
      {
        creativeIntent: 'Ground the performance',
        narrativeMode: 'Hybrid',
        visualThesis: 'Soft and intimate',
        paletteStrategy: 'Muted pink and blue',
        lightingDoctrine: 'Soft motivated practicals',
        cameraDoctrine: 'Slow restrained camera',
        continuityRules: 'Preserve bedroom geography',
        allowedDisruptionRules: 'Only break on chorus',
        performanceArc: 'Grows from internal to external',
        referenceSummary: 'No external references',
      },
      [scene]
    );

    expect(prompt).toContain('dream pop intimacy');
    expect(prompt).toContain('Preserve bedroom geography');
    expect(prompt).toContain('sceneNumber');
  });
});
