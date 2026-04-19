import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { resetProjectLibraryForTests } from './utils/projectLibrary';
import { createSceneDraft } from './utils/storyboardProject';
import { setupMockProjectFileSystem } from './utils/testFileSystem';

const mocks = vi.hoisted(() => ({
  generateVisualBible: vi.fn(),
  generateBeatMap: vi.fn(),
  generateSceneCards: vi.fn(),
  auditContinuity: vi.fn(),
  generateSceneImage: vi.fn(),
}));

vi.mock('./services/geminiService', () => ({
  normalizeCreativeIntake: (input: unknown) => input,
  generateVisualBible: mocks.generateVisualBible,
  generateBeatMap: mocks.generateBeatMap,
  generateSceneCards: mocks.generateSceneCards,
  auditContinuity: mocks.auditContinuity,
  generateSceneImage: mocks.generateSceneImage,
}));

describe('App staged workflow', () => {
  beforeEach(() => {
    localStorage.clear();
    resetProjectLibraryForTests();
    setupMockProjectFileSystem();

    mocks.generateVisualBible.mockResolvedValue({
      creativeIntent: 'Build a restrained performance-led world.',
      narrativeMode: 'Hybrid',
      visualThesis: 'Controlled emotional escalation.',
      paletteStrategy: 'Blue and amber.',
      lightingDoctrine: 'Motivated practicals.',
      cameraDoctrine: 'Measured handheld.',
      continuityRules: 'Preserve palette and identity.',
      allowedDisruptionRules: 'Only break at chorus.',
      performanceArc: 'Escalate with each section.',
      referenceSummary: 'No external refs.',
    });

    mocks.generateBeatMap.mockResolvedValue([
      {
        id: 'section-1',
        songPart: 'Verse 1',
        timeRange: '0:00 - 0:20',
        lyricsRange: 'line 1 - 4',
        dramaticFunction: 'Set the scene',
        energyLevel: 'Medium',
        visualIntensity: 'Medium',
        recommendedSceneCount: 2,
        transitionIn: 'Cold open',
        transitionOut: 'Straight cut',
        continuityPriority: 'Preserve the room and palette',
        allowedVariation: 'Only through framing and motion',
      },
    ]);

    const generatedScenes = [
      createSceneDraft({
        id: 'scene-1',
        part: 'Verse 1',
        timecode: '0:00 - 0:10',
        narrativePurpose: 'Set the world',
        sceneGoal: 'Introduce the singer',
        emotion: 'Contained',
        description: 'Singer by the window',
        transitionIn: 'Cold open',
        transitionOut: 'Straight cut',
      }),
      createSceneDraft({
        id: 'scene-2',
        part: 'Verse 1',
        timecode: '0:10 - 0:20',
        narrativePurpose: 'Escalate tension',
        sceneGoal: 'Move closer to the reveal',
        emotion: 'Anxious',
        description: 'Singer turns toward camera',
        transitionIn: 'Straight cut',
        transitionOut: 'Straight cut',
      }),
    ];

    mocks.generateSceneCards.mockResolvedValue(generatedScenes);
    mocks.auditContinuity.mockResolvedValue({
      scenes: generatedScenes,
      sequenceWarnings: [],
    });
    mocks.generateSceneImage.mockResolvedValue('data:image/jpeg;base64,AAAA');
  });

  it('keeps intake data when navigating back through the stepper', async () => {
    const user = userEvent.setup();
    render(<App />);

    const lyricsField = screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...');
    const conceptField = screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...');

    await user.type(lyricsField, 'lyric 1\nlyric 2');
    await user.type(conceptField, 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Advanced Controls/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Creative Mode/i), 'Performance');
    await user.click(screen.getByRole('button', { name: /Apply & Return/i }));

    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));
    expect(await screen.findByText(/Lock The World Before Scenes/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open Intake step/i }));

    expect(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...')).toHaveValue('lyric 1\nlyric 2');
    expect(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...')).toHaveValue('neon noir heartbreak');
    expect(screen.getByText('Performance')).toBeInTheDocument();
  });

  it('saves the current workspace into the project library and shows project detail', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');

    await user.click(screen.getByRole('button', { name: /Save Project/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const nameInput = screen.getByPlaceholderText('Enter a project name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Library Smoke Test');
    await user.click(screen.getByRole('button', { name: /Choose Folder & Save/i }));

    await waitFor(() => {
      expect(screen.getByText(/Saved "Library Smoke Test"/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Project Library/i }));
    expect(await screen.findByText(/Saved Sessions Hub/i)).toBeInTheDocument();
    expect((await screen.findAllByText('Library Smoke Test')).length).toBeGreaterThan(1);
    expect(screen.getByRole('button', { name: /Open Selected Project/i })).toBeInTheDocument();
    expect(screen.getAllByText(/neon noir heartbreak/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /Mark Favorite/i }));
    await waitFor(() => {
      expect(screen.getByText(/Marked "Library Smoke Test" as a favorite/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Rename Project/i }));
    const renameInput = screen.getByLabelText(/Rename selected project/i);
    await user.clear(renameInput);
    await user.type(renameInput, 'Library Renamed');
    await user.click(screen.getByRole('button', { name: /Save Name/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Library Renamed').length).toBeGreaterThan(0);
    });

    await user.click(screen.getByRole('button', { name: /Back To Workspace/i }));
    expect(await screen.findByText(/Review Progress/i)).toBeInTheDocument();
  });

  it('closes floating panels with Escape for faster keyboard use', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Advanced Controls/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('moves through the staged workflow and marks continuity stale after an impactful edit', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));

    expect(await screen.findByText(/Lock The World Before Scenes/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Approve & Continue/i }));
    expect(await screen.findByText(/Shape The Song Arc/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Approve & Generate Scenes/i }));
    expect(await screen.findByText(/Storyboard Summary/i)).toBeInTheDocument();

    const emotionLabel = screen.getAllByText('Emotion')[0];
    const emotionContainer = emotionLabel.parentElement as HTMLElement;
    const emotionTextarea = emotionContainer.querySelector('textarea') as HTMLTextAreaElement;
    await user.clear(emotionTextarea);
    await user.type(emotionTextarea, 'Explosive');
    fireEvent.blur(emotionTextarea);

    await waitFor(() => {
      expect(screen.getByText(/[1-9]\d* warning item\(s\)/i)).toBeInTheDocument();
      expect(screen.getAllByText(/^Soft Gate$/i).length).toBeGreaterThan(0);
    });
  });

  it('opens a concise storyboard preview popup with a compact scene grid', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Continue/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Generate Scenes/i }));

    expect(await screen.findByText(/Storyboard Summary/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Preview Board/i }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/Quick contact-sheet view/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Visual Thesis/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Singer by the window/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/^1$/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Close Preview/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Close Preview/i }));
    expect(await screen.findByText(/Storyboard Matrix/i)).toBeInTheDocument();
  });

  it('opens references in a popup and scrolls after adding a new scene from the floating toolbar', async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.spyOn(Element.prototype, 'scrollIntoView');
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Continue/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Generate Scenes/i }));

    await user.click(screen.getByRole('button', { name: /References/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Reference Inputs/i)).toBeInTheDocument();
    expect(within(dialog).getAllByText(/Style Reference/i).length).toBeGreaterThan(0);
    await user.click(within(dialog).getByRole('button', { name: /Close/i }));

    await user.click(screen.getByRole('button', { name: /Add Scene/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/New Scene/i).length).toBeGreaterThan(0);
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });

    scrollIntoViewMock.mockRestore();
  });

  it('keeps storyboard actions in an independent fixed rail on the right side', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Continue/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Generate Scenes/i }));

    const actionRail = await screen.findByTestId('storyboard-action-rail');

    expect(actionRail.className).toContain('fixed');
    expect(actionRail.className).toContain('right-4');
    expect(actionRail.className).not.toContain('sticky');
  });

  it('aligns the toolbar collapse arrow left when open and centers action icons when collapsed', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText('INSERT LYRICAL DATA HERE...'), 'lyric 1\nlyric 2');
    await user.type(screen.getByPlaceholderText('DEFINE VISUAL PARAMETERS, LIGHTING, MOOD...'), 'neon noir heartbreak');
    await user.click(screen.getByRole('button', { name: /Generate Visual Bible/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Continue/i }));
    await user.click(await screen.findByRole('button', { name: /Approve & Generate Scenes/i }));

    const collapseButton = await screen.findByRole('button', { name: /Collapse toolbar/i });
    expect(collapseButton.parentElement?.className).toContain('justify-start');

    await user.click(collapseButton);

    const expandButton = await screen.findByRole('button', { name: /Expand toolbar/i });
    const previewButton = screen.getByRole('button', { name: /Preview Board/i });

    expect(expandButton.parentElement?.className).toContain('justify-center');
    expect(previewButton.className).toContain('justify-center');
    expect(previewButton.className).toContain('gap-0');
  });
});
