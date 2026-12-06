# Illusion Finder

Optical illusions built from the mechanism behind them. Each one has sliders for its parameters and a heuristic "predicted strength" score. **Find strongest** searches the settings for the highest score, and **Discover** generates and ranks candidates across all mechanisms. The covered mechanisms are lightness contrast, geometric distortion, motion from static images, grid effects and colour afterimages. **Reveal** shows what is really there, and **Present** runs full screen.

The scores are hand-built from trends reported in the illusion literature. They are not a fitted model (see "How the scores work" on the page).

## Run
```
git clone https://github.com/leftbrain847/illusions && cd illusions
open illusions.html        # or any browser; one self-contained file, no build, no network
```

## Test
```
node --test                # Node 22+; CI runs the same thing
```
`tests/illusions.test.mjs` loads the engine straight out of `illusions.html` (the `<script id="engine">` block) and checks rendering, the strength trends, the finder and discovery.

## Deployed
- Day snapshot: `snapshots/2026-12-05 - Illusion Finder.html` (public; frozen, never edited)
- Living version: `live/Illusion Finder.html` (written by later changes with `--live`)

## Ship a sprint day
Set `project` in `sprint.config.json`, then freeze the day's page:
```
node scripts/snapshot.mjs <page.html>            # private
node scripts/snapshot.mjs <page.html> --public   # opts in to the public sprint site
```
Commit `snapshots/` to `main` (via PR). The index's nightly refresh logs the day automatically; public pages still have to pass its UAT and secret scan.

After the day, changes refresh the living version instead (never a new snapshot). `sprint.config.json` has `"public": true`, so the living version stays public:
```
node scripts/snapshot.mjs illusions.html --live
```
