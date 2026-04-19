# Directorial Storyboard System Spec

## Document Status

- Status: Draft for implementation planning
- Scope: Product, prompt, continuity, and UX specification
- Target app: `MV Storyboard AI`
- Purpose: Upgrade the current app from a scene idea generator into a director-grade storyboard planning system

## 1. Problem Statement

The current product can generate visually interesting scenes from lyrics, concept, story idea, and optional audio. However, it behaves more like an inspiration generator than a professional storyboard engine.

Current limitations:

- Scenes can be vivid individually but do not reliably form a coherent directorial sequence.
- Continuity between adjacent scenes is not a default system rule.
- Style consistency depends too much on manual references and user intervention.
- The system does not explicitly reason about cinematic progression, sequence function, shot grammar, or visual escalation.
- The UI helps users generate outputs, but it does not yet guide them through the thinking process of a director or cinematographer.

This spec defines the future system required to make output feel closer to professional music-video previsualization and storyboard planning.

## 2. Product Vision

Build a system that thinks like an experienced music video director and image director:

- It should understand the song as a dramatic arc, not just a pile of lyrics.
- It should create scenes with narrative purpose, not just descriptive variety.
- It should preserve continuity by default and only introduce visual disruption when justified.
- It should help users shape a coherent visual language even if they are not filmmaking experts.
- It should expose creative control in a way that feels powerful but not overwhelming.

The final product should function as a hybrid of:

- director treatment generator
- visual bible builder
- beat/sequence planner
- storyboard scene editor
- continuity-aware image prompt orchestrator

## 3. Core Principles

### 3.1 Directorial Thinking First

Every generated scene must answer:

- Why does this scene exist?
- What is its emotional and narrative job?
- What changed from the previous scene?
- What must remain stable from the previous scene?

### 3.2 Continuity by Default

The system must assume continuity unless a justified shift is explicitly introduced.

Continuity includes:

- character identity
- wardrobe state
- prop state
- set geography
- time of day
- weather conditions
- lighting logic
- color script
- camera grammar
- emotional trajectory

### 3.3 Variation by Justification

Visual change is good only when motivated.

Examples of justified change:

- chorus drop or payoff
- memory/dream entry
- fantasy rupture
- time jump
- location jump
- emotional break
- perspective reversal
- character transformation

### 3.4 Hierarchical Creative Control

Creative decisions should be made in this order:

1. Global visual identity
2. Song structure and dramatic map
3. Sequence goals
4. Scene-level execution
5. Image generation details

The system should avoid making isolated scene decisions before global rules are established.

### 3.5 Expert UX, Not Expert-Only UX

The UI should guide non-expert users toward better filmmaking decisions without requiring film-school vocabulary.

This means:

- plain-language labels with advanced optional fields
- strong defaults
- progressive disclosure
- visual warnings for continuity breaks
- helpful templates, not empty boxes

## 4. Future System Overview

The future pipeline should be redesigned into five stages.

### Stage A: Creative Intake

User provides:

- lyrics
- concept / vibe
- story idea
- optional audio
- optional style references
- optional character references
- optional user-selected creative mode

### Stage B: Visual Bible Generation

System creates a global creative blueprint before generating scenes.

Output should include:

- visual world summary
- color palette logic
- lighting doctrine
- camera doctrine
- character styling doctrine
- set/prop language
- performance energy profile
- continuity rules
- escalation rules
- justified break rules

### Stage C: Beat Map / Sequence Plan

System maps the song structure into dramatic units.

Output should include:

- sections of the song
- section purpose
- emotional energy curve
- visual density curve
- scene count recommendation by section
- transitions between sections

### Stage D: Scene Card Generation

System creates detailed scene cards with continuity-aware fields and sequence logic.

### Stage E: Scene Image Generation

System generates images using:

- global visual bible
- section context
- current scene card
- previous scene continuity payload
- style reference
- character reference
- user overrides

## 5. Output Model Requirements

The future scene structure should be expanded beyond the current schema.

### 5.1 Visual Bible Model

Suggested fields:

- `projectTitle`
- `creativeIntent`
- `narrativeMode`
- `visualThesis`
- `worldType`
- `paletteStrategy`
- `lightingDoctrine`
- `cameraDoctrine`
- `framingDoctrine`
- `lensDoctrine`
- `textureDoctrine`
- `movementDoctrine`
- `characterConsistencyRules`
- `continuityRules`
- `allowedDisruptionRules`
- `performanceArc`
- `referenceSummary`

### 5.2 Beat Map Model

Suggested fields:

- `sectionId`
- `songPart`
- `timeRange`
- `lyricsRange`
- `dramaticFunction`
- `energyLevel`
- `visualIntensity`
- `recommendedSceneCount`
- `transitionIn`
- `transitionOut`
- `continuityPriority`
- `allowedVariation`

### 5.3 Scene Card Model

Suggested fields:

- `id`
- `sequenceNumber`
- `songPart`
- `timecode`
- `lyrics`
- `narrativePurpose`
- `sceneGoal`
- `emotion`
- `description`
- `setting`
- `timeOfDay`
- `weather`
- `lighting`
- `cameraMovement`
- `shotType`
- `lensFeel`
- `framing`
- `cameraAngle`
- `blocking`
- `foregroundElements`
- `backgroundElements`
- `assets`
- `wardrobeState`
- `characterExpression`
- `characterAction`
- `transitionIn`
- `transitionOut`
- `continuityHold`
- `changeBeat`
- `visualEscalation`
- `continuityRisk`
- `imagePromptSummary`

### 5.4 Continuity Payload Model

This should be automatically derived for each generated scene.

Suggested fields:

- `previousSceneId`
- `sameLocation`
- `sameWardrobe`
- `sameLightingFamily`
- `samePaletteBand`
- `sameLensFamily`
- `sameCharacterState`
- `mustRetain`
- `mayChange`
- `justifiedShiftReason`

## 6. Prompt Architecture Spec

The app should no longer rely on a single scene-generation prompt alone.

### 6.1 Prompt Chain

Recommended chain:

1. Intake normalization prompt
2. Visual bible prompt
3. Beat map prompt
4. Scene card prompt
5. Continuity audit prompt
6. Image prompt synthesis prompt

### 6.2 Intake Normalization Prompt

Purpose:

- clean input ambiguity
- detect contradictions
- infer likely genre language
- identify whether the user wants performance-led, narrative-led, symbolic, hybrid, or abstract visual storytelling

### 6.3 Visual Bible Prompt

The prompt must instruct the model to act as:

- music video director
- image director
- cinematographer-aware creative planner

The output must define:

- what visual elements are fixed
- what can evolve gradually
- what can only change after a justified transition

### 6.4 Beat Map Prompt

The prompt must instruct the model to:

- read the whole song as an emotional curve
- define structural peaks and troughs
- decide where intensity should rise or relax
- determine where visual novelty is appropriate

The beat map must prevent every scene from feeling equally intense.

### 6.5 Scene Generation Prompt

The prompt must instruct the model to generate scenes with:

- clear purpose
- continuity from the previous scene
- progression toward the next scene
- professional shot logic
- consistency with the visual bible

The prompt must explicitly say:

- each scene must inherit key continuity attributes from the previous scene unless a justified break is declared
- scene-to-scene variation should be cumulative and controlled, not random
- avoid abrupt shifts in location, lighting, wardrobe, or visual language without narrative reason

### 6.6 Continuity Audit Prompt

This is a required step before finalizing scenes.

The system should ask the model to inspect the generated scene list for:

- abrupt location changes
- wardrobe inconsistency
- lighting inconsistency
- contradictory emotional pacing
- duplicate scenes
- generic camera language
- weak sequence progression
- missing payoff moments

The audit should either:

- auto-fix minor issues
- or flag issues back to the user

### 6.7 Image Prompt Synthesis Prompt

The image prompt should be generated from structured scene data, not from freeform description alone.

It should combine:

- global visual bible
- section mood
- scene card data
- continuity payload
- style reference summary
- character reference summary

The final prompt must distinguish:

- locked attributes
- soft guidance
- allowed variation

## 7. Continuity Engine Spec

Continuity must become a first-class system, not an optional manual reference trick.

### 7.1 Continuity Rules

By default, scene `N` should inherit from scene `N-1`:

- character identity
- costume continuity unless changed on purpose
- prop continuity if props remain in sequence
- world lighting family
- palette family
- lens/camera family
- emotional line
- spatial logic

### 7.2 Automatic Previous Scene Context

The app should automatically supply previous scene context when generating the next scene image.

This should not depend on manual `@Scene N` text references.

Manual references may remain available as overrides, but default continuity must be automatic.

### 7.3 Continuity Modes

Recommended user-facing modes:

- `Strict Continuity`
  Best for narrative MV, short film style, and character-driven work.

- `Balanced Continuity`
  Best default. Maintains identity while allowing controlled variation.

- `Expressive Variation`
  For stylized, abstract, or performance-heavy music videos where visual shifts are more aggressive.

### 7.4 Continuity Breaks

The system should only allow abrupt visual changes when tagged with a reason such as:

- chorus explosion
- dream shift
- memory flash
- perspective inversion
- time jump
- fantasy intrusion
- stage/performance cutaway

Each break should be visible in the UI and reviewable by the user.

### 7.5 Continuity Warnings

The system should detect and flag:

- wardrobe mismatch
- scene lighting mismatch
- jump from interior to exterior without transition
- emotional mismatch between adjacent scenes
- abrupt lens or shot logic change
- prop disappearance
- unexplained change in character expression level

## 8. UI/UX Spec

The UI must support professional thinking without making the user fill 40 fields before any result appears.

### 8.1 UX Design Goals

- reduce ambiguity
- increase output quality through guided structure
- preserve speed for first-time use
- unlock advanced directorial controls when needed

### 8.2 Recommended User Flow

#### Step 1: Creative Intake

Fields:

- lyrics
- concept / vibe
- story idea
- optional audio
- language

Optional advanced controls:

- visual mode: narrative / performance / hybrid / abstract
- continuity mode
- scene density
- realism vs stylization

#### Step 2: Visual Bible Review

Before scene generation, show a generated visual bible summary the user can approve or edit.

UI should show:

- overall visual direction
- palette
- lighting strategy
- camera strategy
- character continuity rules
- when visual disruption is allowed

This is critical because many continuity problems come from skipping this stage.

#### Step 3: Beat Map Review

Show a song-structure panel that explains:

- what each section is doing emotionally
- how many scenes are planned for it
- which sections are stable versus explosive

#### Step 4: Scene Card Editor

Scene cards should support:

- summary view
- expanded professional view
- continuity indicators
- transition indicators
- previous/next relation preview

#### Step 5: Image Generation

Each image generation action should show:

- inherited continuity attributes
- active global references
- active style locks
- reason for allowed variation

### 8.3 Progressive Disclosure

Default user should see:

- simple summary
- only the most important controls

Advanced user should be able to open:

- shot language
- continuity rules
- transition logic
- lens/framing details
- wardrobe/prop state

### 8.4 UX Components to Add Later

- `Visual Bible Panel`
- `Beat Map Timeline`
- `Continuity Mode Switcher`
- `Continuity Warning Badge`
- `Scene Transition Inspector`
- `Global Style Lock`
- `Character Identity Lock`
- `Continuity Diff View`

### 8.5 Scene Card UX Requirements

Each scene card should make these relationships visible:

- inherits from previous scene
- changes introduced here
- affects next scene

Recommended visual indicators:

- continuity chip
- variation chip
- break-justification chip
- warning chip

### 8.6 Editing UX Rules

- Editing a scene should optionally trigger downstream continuity review.
- If user changes wardrobe, location, lighting, or emotional intensity, the app should ask:
  "Apply this change only here, or propagate forward?"
- If user changes global style logic, the app should offer:
  "Regenerate prompts only" or "Regenerate prompts and images."

## 9. Professional Quality Criteria

The system should treat a storyboard as professional only if most of the following are true:

- scenes have distinct narrative jobs
- emotional arc escalates with the song
- camera language is intentional, not repetitive
- visual change feels motivated
- style remains coherent across the sequence
- character continuity remains stable unless intentionally broken
- sections of the song feel different in the right way, not random
- chorus moments earn their payoff
- bridge or breakdown moments shift logic in a meaningful way
- image prompts do not contradict previous scenes

## 10. Validation Rules

### 10.1 Hard Validation

The system should reject or flag:

- empty scene purpose
- no continuity info for scenes after scene 1
- abrupt location/lighting changes with no transition note
- image prompt missing global style context
- character scene missing identity lock when character continuity is required

### 10.2 Soft Validation

The system should warn:

- too many scenes with identical emotional intensity
- repeated camera movement patterns
- repeated shot scale without reason
- generic settings repeated across the whole piece
- chorus scenes not visually elevated enough

## 11. Metrics for Success

We should measure system success using both subjective and structural metrics.

### 11.1 Output Metrics

- continuity warning rate
- average number of scene revisions before approval
- percentage of scenes with explicit narrative purpose
- percentage of generated images accepted without manual reprompting

### 11.2 User Metrics

- time to first usable storyboard
- user confidence after generation
- user understanding of why scenes connect
- frequency of continuity-related complaints

### 11.3 Creative Quality Metrics

- perceived coherence
- perceived cinematic progression
- perceived style consistency
- perceived professionalism

## 12. Implementation Phasing

### Phase 1: Data and Prompt Foundation

- introduce visual bible model
- introduce beat map model
- expand scene schema
- redesign scene prompt into chained generation

### Phase 2: Continuity Engine

- add automatic previous-scene continuity context
- add continuity payload generation
- add continuity audit step
- keep manual `@Scene` references as optional override

### Phase 3: UX Layer

- add visual bible review step
- add beat map review step
- add continuity mode selector
- add continuity chips and warnings to scene cards

### Phase 4: Smart Editing

- downstream continuity impact analysis
- propagate-or-localize editing choices
- continuity diff preview

### Phase 5: Quality Optimization

- better transition design
- stronger shot grammar recommendations
- smarter chorus/bridge escalation
- prompt compression and performance tuning

## 13. Non-Goals for Initial Implementation

To keep scope realistic, these are not mandatory in the first implementation pass:

- full shot-list export for production crews
- budget-aware production planning
- scheduling and call-sheet generation
- multi-character continuity graph
- live collaborative review mode

## 14. Immediate Product Decisions to Lock Before Coding

These questions should be answered before implementation starts:

1. Is the default creative mode narrative-first, performance-first, or hybrid?
2. Which continuity mode should be the default?
3. Do we require a visual bible approval step, or allow skip?
4. Should beat map review be editable or read-only in v1?
5. When a user edits one scene, do we auto-suggest downstream updates immediately or only on request?
6. Which advanced fields are visible by default versus hidden behind an "advanced directorial controls" panel?

## 15. Recommended Default Product Stance

For the first serious implementation, recommended defaults are:

- creative mode: `Hybrid`
- continuity mode: `Balanced Continuity`
- require visual bible generation before scene generation: `Yes`
- beat map review: `Editable light-touch`
- continuity audit before image generation: `Yes`
- previous-scene context on image generation: `Automatic`

## 16. Summary

The future system should stop thinking in terms of:

- "generate a list of scenes from lyrics"

and start thinking in terms of:

- "design a coherent directorial treatment"
- "translate that treatment into a structured beat map"
- "generate sequence-aware scene cards"
- "preserve continuity by default"
- "allow variation only when justified"

This is the shift required to make the app feel not only creative, but professionally directed.
