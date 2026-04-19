# Stepper + Floating Popup UX Spec

## Document Status

- Status: Draft for implementation
- Scope: UI/UX specification only
- Target app: `MV Storyboard AI`
- Depends on current staged workflow:
  - `Creative Intake`
  - `Visual Bible Review`
  - `Beat Map Review`
  - `Storyboard Workspace`

## 1. Why This Change Is Needed

The current staged workflow is logically correct, but the interaction model is still fragmented.

Current pain points:

- Each stage behaves like a separate page block rather than one guided sequence.
- The user does not always feel where they are in the overall workflow.
- Moving between stages is possible, but the UI does not strongly communicate progress, completion, or what remains.
- Many editable fields are displayed inline at once, which increases cognitive load.
- Some secondary or advanced edits would be faster and cleaner as contextual overlays instead of always-visible sections.

This spec redesigns the staged workflow into a stepper-driven experience with persistent state and floating popups for fast editing.

## 2. UX Goals

- Make the staged flow visually obvious and easy to follow.
- Keep all step data persistent while moving back and forth.
- Reduce page-jumping and mental context switching.
- Support fast edits without forcing users into a full-screen mode change.
- Preserve the directorial logic already implemented.
- Keep the app feeling like one workspace, not four disconnected screens.

## 3. Business Logic Review

The current business logic already supports this redesign well.

### 3.1 Existing State Model

The app already stores a single project-level object containing:

- `intake`
- `visualBible`
- `beatMap`
- `scenes`
- `references`
- `metadata.stage`

This means:

- step data already survives stage transitions
- no backend persistence change is required for basic step navigation
- the main missing piece is interaction design, not core data architecture

### 3.2 Existing Stage Transitions

Current transitions are:

- intake generates visual bible
- visual bible approval generates beat map
- beat map approval generates scenes
- storyboard handles editing and continuity

This logic should remain intact.

The redesign should not change the core generation order. It should only improve how the user sees and manipulates that flow.

### 3.3 Existing Editing Behavior

Current behavior:

- editing visual bible fields updates project state immediately
- editing beat map fields updates project state immediately
- editing scene continuity-impact fields marks downstream scenes as stale
- continuity is recomputed manually by user action

This should remain intact and become more visible through better UX affordances.

## 4. New Interaction Model

The new UI should be a **single-screen guided workspace** built around a **horizontal or vertical stepper**, depending on viewport width.

### 4.1 Primary Shell

The page should have 3 persistent regions:

1. `Global Header`
2. `Stepper Rail / Stepper Bar`
3. `Active Step Workspace`

Optional:

4. `Right-side quick inspector` or floating action stack

### 4.2 Stepper Model

The main navigation should be a real stepper, not just stage buttons.

Steps:

1. `Intake`
2. `Visual Bible`
3. `Beat Map`
4. `Storyboard`

Each step should show:

- name
- completion state
- current active state
- warning state if that step has unresolved issues
- optional short summary

### 4.3 Stepper States

Each step can be:

- `locked`
- `available`
- `active`
- `completed`
- `warning`
- `stale`

Recommended mapping:

- `Intake`
  - completed if required fields are filled and initial generation has been done
- `Visual Bible`
  - completed after generation and first approval
  - warning if key fields are empty or too generic
- `Beat Map`
  - completed after generation and first approval
  - warning if no sections or invalid section values
- `Storyboard`
  - warning if continuity warnings exist
  - stale if continuity recompute is needed

## 5. Layout Spec

### 5.1 Desktop

Preferred layout:

- left: compact vertical stepper
- center: active step content
- right: floating contextual panels or a dock for quick actions

Alternative acceptable layout:

- top horizontal stepper
- center content canvas
- floating popup anchored over content

### 5.2 Mobile / Tablet

Preferred layout:

- top horizontal scrollable stepper
- one active step content area
- floating popup becomes bottom sheet

### 5.3 Navigation Behavior

When user clicks a step:

- if the step is already available, switch immediately
- do not lose data
- do not auto-regenerate anything
- preserve scroll only if helpful, otherwise reset to step top

When user clicks a locked future step:

- show a small explanation:
  - for example: `Approve the Visual Bible first to unlock Beat Map`

## 6. Data Persistence Rules Between Steps

This is a hard requirement.

### 6.1 Persistence Model

All step data must remain in memory inside the existing `project` state.

Moving between stepper items must:

- never clear step data
- never reset form values
- never discard edits
- never require user to re-enter information

### 6.2 Draft vs Approved State

Each step should conceptually support:

- `draft`
- `approved`

This does not necessarily require backend persistence changes for v1, but the UI should reflect it.

Recommended behavior:

- user edits inside a step create draft state immediately
- approval marks that step as approved
- editing an already-approved step should change it back to `edited after approval` or `stale`, depending on the step

### 6.3 Suggested Step Metadata Extensions

If needed, add lightweight UI metadata later:

- `intakeTouched`
- `visualBibleApproved`
- `beatMapApproved`
- `visualBibleDirty`
- `beatMapDirty`
- `storyboardDirty`

These are UX-state helpers, not core domain entities.

## 7. Floating Popup Model

Floating popups should be used for **secondary, advanced, or context-specific editing**, not for the main required content.

### 7.1 Popup Use Cases

Good candidates for floating popup editing:

- advanced intake settings
- detailed visual bible field editing
- beat map section detail editing
- directorial advanced controls on a scene
- continuity warning detail
- transition inspector
- reference manager

Not ideal as popup:

- the main lyrics field
- the core concept field
- the main storyboard grid itself

### 7.2 Popup Types

The system should support 3 overlay patterns:

1. `Floating dialog`
   - centered modal for focused edits
2. `Anchored popover`
   - small local editor attached to a card or button
3. `Slide-over / side panel`
   - best for complex edit forms while keeping main canvas visible

### 7.3 Popup Recommendation by Stage

#### Intake

Use popup for:

- directorial controls
- continuity mode
- density
- stylization
- locale
- audio metadata summary

Main screen should keep only:

- lyrics
- concept
- story idea
- main CTA

#### Visual Bible

Main screen should show visual bible as summary cards.

Clicking a card opens a floating popup to edit its full text.

Example:

- card shows `Visual Thesis` summary
- click `Edit` opens popup with textarea
- save closes popup and updates card summary immediately

#### Beat Map

Main screen should show beat map as compact section cards or mini timeline rows.

Clicking a section opens popup for:

- dramatic function
- energy
- visual intensity
- continuity priority
- allowed variation
- transitions

#### Storyboard

Main scene card should remain compact.

Popup should handle:

- advanced shot grammar
- continuity detail
- manual overrides
- transition inspection
- previous-scene inheritance summary

### 7.4 Popup Behavior Rules

- open/close must be instant
- edits inside popup should write directly to project state
- closing popup must not discard changes unless the design explicitly uses draft-local editing
- popup should include:
  - title
  - close button
  - optional save button if needed
  - keyboard escape support
  - click outside close, except when destructive unsaved draft rules exist

### 7.5 Popup Save Strategy

Recommended default:

- auto-save on change into project state
- popup close simply dismisses UI, not data

Reason:

- the project model already holds draft state well
- this keeps editing fast and reduces friction

## 8. Step-by-Step UX Specification

### Step 1: Intake

#### Main View

Main surface should show:

- lyrics
- concept / vibe
- story idea
- primary CTA: `Generate Visual Bible`

#### Secondary Controls

A button such as `Directorial Settings` opens floating popup containing:

- creative mode
- continuity mode
- scene density
- stylization
- output locale
- optional audio info

#### Interaction Notes

- imported project should restore this step and populate fields immediately
- user should be able to revisit intake later without losing downstream data
- if intake is edited after approval, downstream steps should show `stale` indicators

### Step 2: Visual Bible

#### Main View

Display visual bible as summary cards:

- creative intent
- visual thesis
- palette strategy
- lighting doctrine
- camera doctrine
- continuity rules
- allowed disruption rules
- performance arc

Each card should show:

- short preview
- status badge
- edit button

#### Popup Behavior

Clicking `Edit` opens popup for full text editing of that card.

Optional popup footer:

- `Regenerate this field`
- `Apply`

#### Approval

Primary CTA:

- `Approve & Continue`

Secondary CTA:

- `Regenerate Bible`

### Step 3: Beat Map

#### Main View

Show beat map as:

- sequence cards
or
- compact timeline rows

Each row/card should display:

- section name
- time range
- dramatic function summary
- energy level
- visual intensity
- recommended scene count

#### Popup Behavior

Clicking a section opens detailed popup editor.

Primary popup fields:

- dramatic function
- transition in
- transition out
- continuity priority
- allowed variation

#### Approval

Primary CTA:

- `Approve & Generate Scenes`

Secondary CTA:

- `Regenerate Beat Map`

### Step 4: Storyboard

#### Main View

Show compact scene cards with:

- scene number
- part / timecode
- purpose
- emotion
- short description
- continuity status chip
- generate image button

#### Popup Behavior

Clicking `Edit Scene` or `Advanced` opens floating popup with:

- shot type
- lens feel
- framing
- camera angle
- transition in/out
- continuity hold
- change beat
- continuity warnings
- must retain
- may change

#### Continuity Behavior

If user changes a continuity-impact field:

- mark current and downstream scenes as `stale`
- display a visible top-level `Recompute Continuity` action
- do not auto-regenerate silently

#### Image Generation Soft Gate

If scene is `warn` or `stale`:

- allow generate
- show warning banner or inline message
- suggest recompute first

## 9. UI Components To Add

### 9.1 New Core Components

- `WorkflowStepper`
- `StepperStep`
- `FloatingEditor`
- `SlideOverEditor`
- `FieldSummaryCard`
- `BeatMapSectionCard`
- `StepStatusBadge`

### 9.2 Optional Helper Components

- `UnsavedDraftIndicator`
- `ContinuityImpactBadge`
- `QuickEditButton`
- `StepCompletionSummary`

## 10. UX Rules for State and Feedback

### 10.1 Always Show Progress

The user should always know:

- current step
- completed steps
- next action
- whether anything needs review

### 10.2 Immediate Feedback

After any meaningful edit:

- update summary card text immediately
- update step badge if needed
- update stale/warning state if needed

### 10.3 Avoid Full Context Loss

Do not replace the whole page when editing one small thing.

Use popup for:

- local detail edits
- advanced controls
- continuity investigation

### 10.4 Keep Primary Action Clear

Each step must have exactly one dominant forward CTA:

- Intake -> `Generate Visual Bible`
- Visual Bible -> `Approve & Continue`
- Beat Map -> `Approve & Generate Scenes`
- Storyboard -> no forced forward CTA, but emphasize `Recompute Continuity` when needed

## 11. Accessibility Requirements

- stepper must be keyboard navigable
- popups must trap focus
- popup close must support `Esc`
- buttons and step states must have clear labels
- warning states must not rely on color only

## 12. Recommended Visual Direction

This redesign should preserve the existing blueprint-lab aesthetic, but interaction hierarchy must shift:

- main page becomes calmer and more summary-driven
- popup surfaces become the place for detailed editing
- stepper becomes the dominant orientation tool

Recommended visual emphasis:

- strong stepper state colors
- compact summary cards
- floating edit surfaces with clear titles and action bars
- sticky forward action area for each step

## 13. Implementation Guidance

### 13.1 What Should Not Change

- existing generation order
- project-level state model
- continuity recompute logic
- import/export behavior
- style and character reference model

### 13.2 What Should Change

- replace rail-like stage switching with real stepper UX
- reduce always-visible form density
- move advanced and secondary editing into floating popup patterns
- add stronger draft/approved/stale/warning affordances

### 13.3 Suggested Technical Direction

- keep `project` as the single source of truth
- keep step navigation in `App.tsx`
- add UI-local popup state per step or per active editor target
- avoid separate duplicate popup form state unless there is a clear need
- use direct updates into project state for speed

## 14. Acceptance Criteria

The redesign is successful when:

- user can move between all steps without losing any entered data
- user can tell current progress instantly from the stepper alone
- main screen at each step shows only essential information
- secondary and advanced edits happen in floating popup form
- continuity state remains visible and understandable
- storyboard editing feels faster because detail editing no longer requires navigating away
- users can import an old project and still use the new stepper flow naturally

## 15. Non-Goals

This spec does not require:

- backend persistence
- multi-user collaboration
- automatic save to server
- rewriting prompt logic
- changing project schema again

It is purely a UI/UX restructuring of the current staged workflow.

## 16. Summary

The right redesign is not to collapse the workflow back into one form.

The right redesign is:

- keep the current business stages
- expose them through a proper stepper
- preserve all state between steps
- move fast edits and advanced edits into floating popup interactions
- make the whole app feel like one guided workspace instead of multiple separate screens

This gives the user:

- better orientation
- faster editing
- less cognitive overload
- stronger confidence when moving through a director-grade workflow
