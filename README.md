# INVICTUS — SHADOW SHIFT

**Studio:** INVICTUS Game Studio  
**Version:** 3.0.0  
**Genre:** 3D Action-Platformer / Spatial Puzzle Adventure  
**Engine:** Three.js (WebGL) + Vite  
**Target Platforms:** Desktop Browsers, Android / iOS Mobile (Landscape Touch), Installable PWA (Offline-capable after first load)

---

## Core Gameplay & Features

- **Two Overlapping Dimensions (`LIGHT` & `SHADOW`)**: Press `Q` (desktop), tap **SHIFT** (mobile), or press `B / X / Y` on a gamepad to switch realities. Platforms, phase gates, hazards, enemies, lighting, sky dome, fog, and music adapt instantaneously.
- **Safe Dimension Switching**: `DimensionManager` validates supporting ground and destination solid overlaps before every switch, rejecting unsafe shifts with a clear visual/audio warning.
- **Full 3D Movement & Camera**: Camera-relative 3D walking/running, variable-height jump + double jump with a mid-air front flip, coyote time, jump buffering, edge detection, moving platform carry, and a smooth orbit-follow camera with solid collision avoidance and dynamic sprint/shift FOV.
- **Pro-Feel Feedback**: Hit-stop freeze frames on impacts, camera shake, dimension-shift color wash and FOV pulse, double-jump ring burst, low-health pulsing vignette, animated level intro cards, and "NEW BEST" callouts on the completion screen.
- **10-Level Handcrafted Campaign**:
  1. **Awakening** — Movement, jumping, camera look, and first Shift.
  2. **The First Shift** — Dimension-only platforms & timing.
  3. **Broken Path** — Chasms, X/Z moving ferries, and crumbling platforms.
  4. **The Forgotten Temple** — Phase gates, switches, and bridges.
  5. **Shadow Trap** — Telegraphed pulse emitters, sweepers, and timed platforms.
  6. **Crystal Energy** — Crystal-locked exit portal requiring all crystals.
  7. **The Moving World** — Chained multi-axis ferries & gates.
  8. **The Lost Guardian** — Shadow Walkers, Watchers, and Sanctum Guardian combat.
  9. **The Final Gate** — Multi-stage twin-switch spatial puzzle.
  10. **The Shadow Core** — Multi-stage finale + Final Guardian encounter & campaign completion.
- **Original Enemies & AI**: `Shadow Walker`, `Shadow Watcher`, `Guardian`, and `Final Guardian` with Idle, Patrol, Detect, Pursuit, Attack, Recovery, and Defeat states.
- **Renderer & Performance**:
  - HDR bloom post-processing pipeline (`EffectComposer` → `RenderPass` → `UnrealBloomPass` → `OutputPass`) on Medium/High presets; direct render on Low.
  - Quality presets (Low / Medium / High) with per-preset DPR caps, shadow map sizes, particle density, background ruins, and bloom strength.
  - Adaptive resolution scaling that steps render DPR down under sustained frame drops and recovers when headroom returns.
  - First-run defaults inferred from device capabilities (touch, cores, memory, `saveData`, reduced-motion preference).
  - Cached palette colors and zero-allocation camera collision math on the hot path.
- **Input**: Keyboard, multi-touch (virtual joystick + Run / Shift / Jump), pointer-drag camera, and **Gamepad API** (standard mapping: left stick / D-pad move, A jump, X/B/Y or RB/RT run, right stick camera, Start pause).
- **PWA & Offline Support**: Web App Manifest, installable icons (including maskable), boot splash, and a service worker (production builds) that precaches the app shell and runtime-caches hashed assets so the game loads offline after the first visit.
- **9 Complete UI Screens**: Splash, Main Menu (+ Credits), Level Selection, Gameplay HUD, Pause, Settings, Level Completion, Game Over, and Campaign Completion — with keyboard focus management, ARIA live regions, fullscreen toggle, and reduced-motion support.
- **Original Procedural Web Audio**: Dual Light/Shadow ambient synth scores and synthesized SFX routed through a master glue compressor and a procedurally generated convolution reverb send.
- **Local Persistence**: Versioned, sanitized saves (unlocked sanctums, best grades, crystal counts, and best times tracked independently) with corrupt-save recovery in `localStorage`.

---

## Controls

### Desktop
- **Move:** `WASD` or Arrow Keys
- **Run:** Hold `Shift`
- **Jump / Double Jump:** `Space`
- **Switch Dimension:** `Q` (or `E`)
- **Camera Look:** Click & drag anywhere on the playfield
- **Restart Sanctum:** `R`
- **Pause:** `Esc` or `P`
- **Fullscreen:** HUD button `⛶` or Main Menu button

### Gamepad (Standard Mapping)
- **Move:** Left Stick / D-pad
- **Look:** Right Stick
- **Jump / Double Jump:** `A`
- **Shift Dimension:** `X`, `B`, or `Y`
- **Run:** `RB`, `RT`, or `LB`
- **Pause:** `Start`

### Mobile (Landscape)
- **Move:** Left Virtual Joystick (push further to run)
- **Run:** Hold `RUN` button
- **Jump / Double Jump:** Tap `▲`
- **Switch Dimension:** Tap `◈ SHIFT`
- **Camera Look:** Drag anywhere on open screen space
- Touch controls stay hidden on mouse/keyboard devices and appear automatically on touch input.

---

## Scoring

- **Gold** — Collect every crystal and finish within the level's par time.
- **Silver** — Collect at least half the crystals (or clear a crystal-free level) outside par time.
- **Bronze** — Any other clear.

Best grade, best crystal count, and best time are tracked independently per sanctum.

---

## Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Run unit tests
npm test
```

> On Windows PowerShell where script execution is restricted, use `npm.cmd test` / `npm.cmd run build`.

## Production Build

```bash
npm run build
npm run preview
```

Output is generated in `dist/`. Service worker registration only runs in production builds; use `npm run preview` to test offline behavior and installability locally.

---

## Project Structure

```
public/
  manifest.webmanifest   PWA manifest
  sw.js                  Service worker (offline app shell + runtime caching)
  favicon.svg, icons/    App icons (192, 512, maskable 512, apple-touch 180)
src/
  main.js                Boot, WebGL check, SW registration, HMR disposal
  config/gameConfig.js   Tuning: physics, camera, colors, quality presets, hit-stop
  core/
    Game.js              Fixed-timestep loop, mode state machine, orchestration
    SceneManager.js      Renderer, bloom composer, adaptive DPR, palette blending
    Scoring.js           Pure grading rules
    SaveManager.js       Sanitized, injectable persistence
    AudioManager.js      Procedural Web Audio + compressor/reverb bus
    InputManager.js      Keyboard, touch, pointer camera, gamepad
  camera/                Orbit-follow camera with collision + dynamic FOV
  player/                Physics controller, animation state, sculpted view
  enemies/               Enemy & boss AI system
  systems/               UI, VFX, hazards, collectibles, energy switches
  world/                 Dimension manager, level loader, platforms, portal, checkpoints
  levels/campaign.js     Ten handcrafted sanctums
  utils/                 formatTime, device profile detection
  styles/main.css        UI, HUD, touch controls, feedback FX, accessibility
tests/                   Vitest suites (dimension, physics, scoring, save, switches, PWA helpers)
```

---

## Quality & Verification

```bash
npm test          # 25 unit tests across 3 suites
npm run build     # Production bundle in dist/
```

The test suite covers dimension-shift validation, player physics (landing, double jump, moving platforms, wall collision), enemy/boss tracking, campaign schema and switch placement reachability, scoring rules, time formatting, save sanitization/recovery/records, 3D energy-switch proximity, device profile defaults, and the double-jump spin state.

---

## Deploying to Vercel

This repository includes a ready-to-use `vercel.json` (build settings plus cache headers for `sw.js`, the manifest, and hashed assets):

1. Push the project to GitHub, GitLab, or Bitbucket (or use the Vercel CLI).
2. With **Vercel CLI**:
   ```bash
   npm i -g vercel
   vercel --prod
   ```
3. Or in the **Vercel Dashboard**:
   - Import the repository
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Click **Deploy**.
