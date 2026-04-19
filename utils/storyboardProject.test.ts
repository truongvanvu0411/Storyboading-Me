import { describe, expect, it } from 'vitest';
import { deriveContinuityAudit, hydrateProject } from './storyboardProject';
import { Scene } from '../types';

describe('storyboardProject utilities', () => {
  it('hydrates a legacy project payload into the new session model', () => {
    const project = hydrateProject({
      scenes: [
        {
          id: 'legacy-1',
          part: 'Intro',
          timecode: '0:00 - 0:15',
          description: 'A moody opening shot',
          cameraMovement: 'Slow push in',
          assets: 'Microphone',
          setting: 'Studio set',
          lighting: 'Blue wash',
          characterExpression: 'Focused',
          lyrics: 'First line',
        },
      ],
    });

    expect(project.metadata.formatVersion).toBe(2);
    expect(project.metadata.stage).toBe('storyboard');
    expect(project.scenes[0].shotType).toBe('Medium shot');
    expect(project.scenes[0].narrativePurpose).toBe('');
    expect(project.references.styleReferenceImage).toBeNull();
  });

  it('derives continuity warnings and previous-scene payloads', () => {
    const scenes: Scene[] = [
      {
        id: 'scene-1',
        part: 'Verse 1',
        timecode: '0:00 - 0:10',
        description: 'Scene one',
        cameraMovement: 'Slow push in',
        assets: 'Lamp',
        characterExpression: 'Calm',
        setting: 'Bedroom',
        lighting: 'Warm practical',
        lyrics: 'line 1',
        narrativePurpose: 'Set the world',
        sceneGoal: 'Introduce protagonist',
        emotion: 'Calm',
        shotType: 'Medium shot',
        lensFeel: '50mm natural perspective',
        framing: 'Centered',
        cameraAngle: 'Eye-level',
        transitionIn: 'Cold open',
        transitionOut: 'Straight cut',
        continuityHold: 'character identity, palette',
        changeBeat: '',
        continuityRisk: 'Low',
        continuityStatus: 'ok',
        continuityWarnings: [],
        mustRetain: [],
        mayChange: [],
      },
      {
        id: 'scene-2',
        part: 'Verse 1',
        timecode: '0:10 - 0:20',
        description: 'Scene two',
        cameraMovement: 'Handheld move',
        assets: 'Lamp',
        characterExpression: 'Panicked',
        setting: 'Street exterior',
        lighting: 'Hard noon sun',
        lyrics: 'line 2',
        narrativePurpose: 'Escalate tension',
        sceneGoal: 'Push the character out of control',
        emotion: 'Panic',
        shotType: 'Close-up',
        lensFeel: '24mm wide distortion',
        framing: 'Off-center',
        cameraAngle: 'Low angle',
        transitionIn: '',
        transitionOut: 'Straight cut',
        continuityHold: '',
        changeBeat: '',
        continuityRisk: 'Low',
        continuityStatus: 'ok',
        continuityWarnings: [],
        mustRetain: [],
        mayChange: [],
      },
    ];

    const audit = deriveContinuityAudit(scenes);

    expect(audit.scenes[1].continuityStatus).toBe('warn');
    expect(audit.scenes[1].continuityWarnings.join(' ')).toContain('Location shifts abruptly');
    expect(audit.scenes[1].continuityPayload?.previousSceneId).toBe('scene-1');
  });
});
