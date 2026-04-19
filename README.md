<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# MV Storyboard AI

This app turns music-video input into a staged directorial workflow instead of a single-pass prompt form.

Current workflow:

1. `Creative Intake`
2. `Visual Bible Review`
3. `Beat Map Review`
4. `Storyboard Workspace`

The goal is to preserve cinematic continuity by default while still allowing motivated variation and escalation.

The current UI is built around a persistent stepper:

- You can move back to earlier steps without losing what you typed.
- Secondary edits now open in floating panels instead of expanding every form inline.
- The main screen for each stage stays summary-first, with detailed editing available on demand.

## Features

- Staged generation flow with review checkpoints
- Stepper-based navigation with persistent per-step state
- Compact sticky stepper for quick stage switching without a heavy header block
- Visual bible generation for global style locks
- Beat map generation for song-structure planning
- Balanced directorial scene schema with narrative and shot-language fields
- Continuity audit with `ok`, `warn`, and `stale` scene states
- Floating quick-edit panels for intake controls, visual bible edits, beat-map edits, and advanced scene direction
- Independent right-side storyboard action rail for preview, references, add-scene, export, continuity recompute, and accent controls
- Storyboard preview popup for a concise contact-sheet overview with scene frames, short notes, and essential setup cues
- In-app project library with saved project list and detail view
- Dedicated project library page with search, filter, thumbnail grid, and detail inspector
- Library management tools: favorite/pin, rename inline, sort modes, and quick compare between saved projects
- Save current workspace directly into a real project folder on disk
- Image metadata tracking for scene renders and global reference assets
- Continuity-aware image prompting with:
  - global visual bible context
  - previous-scene continuity payload
  - style reference
  - character reference
  - optional manual `@Scene N` override
- Backward-compatible import of legacy ZIP exports
- New-format project export/import with richer metadata and references

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Testing

- Run the test suite:
  `npm run test:run`
- Run tests in watch mode:
  `npm run test`
- Run a production build:
  `npm run build`

## Import / Export Compatibility

- Legacy ZIPs that only contain `scenes` are still supported.
- New exports include:
  - intake settings
  - visual bible
  - beat map
  - enriched scene metadata
  - style / character references

## Project Saving

- Use `Save Project` in the header to save the current workspace directly into a connected project folder.
- On the first save, the app asks you to choose a root folder. Inside that root, it creates `storyboard-projects/` and stores every saved session there as JSON.
- Open `Project Library` to enter the saved-sessions page, where you can:
   - search by project name, concept, or stage
   - filter by workflow stage or asset state
   - sort by favorites, recency, name, scene count, or frame count
   - browse projects in a thumbnail grid
   - mark important projects as favorites
   - rename saved projects inline
   - compare two saved projects side by side from the detail inspector
   - inspect project detail and image metadata in the side panel
   - reopen any saved project into the main workspace
- Each save writes:
   - `storyboard-projects/index.json`
   - `storyboard-projects/<project-folder>/project.json`
   - `storyboard-projects/<project-folder>/project-summary.json`
   - `storyboard-projects/<project-folder>/image-metadata.json`
- The browser no longer needs to keep full saved projects in `localStorage`, which avoids quota failures when scenes include large embedded image data.
- `Copy JSON To Another Folder` is still available as a secondary export action.
- Folder-backed saving does not replace ZIP import/export.

## Notes

- If no Gemini API key is available, text-generation stages fall back to deterministic local defaults so the staged workflow can still be exercised.
- Image generation still requires a valid Gemini API key.
- If you revisit an earlier step and adjust inputs, the new values stay in the UI. Regenerate the downstream step when you want the generated outputs to reflect those updated inputs.
- In the storyboard step, the main actions live in an independent right-side rail that stays available while you scroll the scene canvas.
- Use `References` in that toolbar to open the global style/character reference popup.
- Use `Add Scene` in that toolbar to append a scene and automatically scroll to the new card at the bottom of the storyboard.
- Use `Preview Board` to open a floating contact-sheet popup for quick director/crew review without leaving the editing workspace.
