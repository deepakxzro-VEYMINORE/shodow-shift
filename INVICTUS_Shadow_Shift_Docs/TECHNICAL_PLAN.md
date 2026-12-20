# TECHNICAL PLAN
## Recommended stack
- Rendering: Three.js (WebGL).
- Language: JavaScript modules.
- Build tool: Vite when the project grows beyond a single HTML prototype.
- Physics: custom lightweight platformer controller initially; consider Rapier only if complex rigid-body puzzles are later required.
- Data: JSON level definitions.
- Save: localStorage for prototype; IndexedDB if save data becomes larger.
- Hosting: static hosting such as Vercel or GitHub Pages.
- Native packaging: consider Capacitor only after browser gameplay is stable.

## Suggested project structure
```text
shadow-shift/
  index.html
  package.json
  public/
    assets/
      models/
      textures/
      audio/
      fonts/
  src/
    main.js
    config/
      gameConfig.js
    core/
      Game.js
      SceneManager.js
      InputManager.js
      SaveManager.js
      AudioManager.js
    player/
      PlayerController.js
      PlayerState.js
      PlayerView.js
    world/
      LevelLoader.js
      Platform.js
      DimensionManager.js
      CheckpointManager.js
      Portal.js
    systems/
      CollectibleSystem.js
      HazardSystem.js
      ObjectiveSystem.js
      UIManager.js
    levels/
      level01.json
      level02.json
      ...
  docs/
    GAME_DESIGN_DOCUMENT.md
    TECHNICAL_PLAN.md
    ART_AND_AUDIO_BIBLE.md
    GAMEPLAY_SCRIPT.md
    PRODUCTION_ROADMAP.md
```

## Module responsibilities
- `Game.js`: owns the game loop and coordinates systems.
- `SceneManager.js`: creates scene, camera, renderer and lights.
- `InputManager.js`: normalizes keyboard and touch input.
- `PlayerController.js`: movement, gravity, jump, collision and respawn.
- `PlayerState.js`: idle/run/jump/fall/shift/hurt state.
- `DimensionManager.js`: active dimension, platform activation and safe-switch checks.
- `LevelLoader.js`: reads JSON level layout and creates entities.
- `CheckpointManager.js`: records safe respawn position.
- `CollectibleSystem.js`: crystal pickup and score.
- `HazardSystem.js`: hazard update and collision.
- `SaveManager.js`: versioned local save data.
- `AudioManager.js`: music, SFX, mute and volume settings.
- `UIManager.js`: HUD, menus, pause and completion screens.

## Core data model
```js
const Dimension = Object.freeze({
  BOTH: "both",
  LIGHT: "light",
  SHADOW: "shadow"
});

const saveData = {
  version: 1,
  unlockedLevel: 1,
  bestScores: {},
  collectedLore: [],
  settings: {
    music: 0.65,
    sfx: 0.8,
    vibration: true,
    leftHanded: false
  }
};
```

Example level JSON:
```json
{
  "id": 1,
  "name": "The First Split",
  "spawn": { "x": 1, "y": 0, "z": 0 },
  "exit": { "x": 28, "y": 1, "dimension": "both" },
  "platforms": [
    { "x": 0, "y": 0, "length": 8, "depth": 5, "dimension": "both" },
    { "x": 9, "y": 0, "length": 4, "depth": 5, "dimension": "light" },
    { "x": 14, "y": 1, "length": 4, "depth": 5, "dimension": "shadow" }
  ],
  "crystals": [
    { "x": 4, "y": 1.4, "z": 0 },
    { "x": 15, "y": 2.4, "z": 0 }
  ],
  "checkpoints": [{ "x": 18, "y": 1, "dimension": "both" }]
}
```

## Dimension switching algorithm
Important: never simply hide a platform while the player is standing on it.

```js
function requestDimensionSwitch(player, nextDimension, platforms) {
  const support = findSupportingPlatform(player, platforms);

  if (support && !platformExistsIn(support, nextDimension)) {
    return { ok: false, reason: "UNSAFE_SUPPORT" };
  }

  const overlappingSolid = findOverlappingPlatform(player, platforms, nextDimension);
  if (overlappingSolid) {
    return { ok: false, reason: "BLOCKED_OVERLAP" };
  }

  setActiveDimension(nextDimension);
  return { ok: true };
}
```

For a later puzzle where a platform disappears beneath the player by design, implement a carefully tested grace period and clear warning. Do not use that rule in the first levels.

## Player update order
1. Read normalized input.
2. Update acceleration and friction.
3. Apply jump buffer and coyote time.
4. Apply gravity.
5. Resolve horizontal collision.
6. Resolve vertical collision.
7. Update grounded state.
8. Update animation.
9. Update camera.
10. Check collectibles, hazards and exit.
11. Update HUD and save only when needed.

## Collision recommendations
- Use simple axis-aligned boxes for static platform collisions.
- Keep collision geometry separate from decorative meshes.
- Use a fixed or semi-fixed physics timestep for consistent movement.
- Avoid relying on mesh triangle collision for basic platforming.
- Test edge cases: landing on platform corners, touching platform sides, switching dimensions while jumping, and respawning near hazards.

## Performance targets
- Aim for stable 60 FPS on capable devices and a stable 30 FPS fallback on lower-end devices.
- Cap device pixel ratio (start around 1.5; lower if needed).
- Use low-poly collision meshes.
- Reuse materials and geometries.
- Use instancing for repeated crystals, particles and decorations.
- Limit dynamic shadows; use baked lighting or fake shadow blobs.
- Pool particles instead of creating/destroying many meshes every frame.
- Compress textures and keep texture sizes appropriate for mobile.
- Provide a low-graphics mode.

## Audio system
Sound categories:
- UI confirm/cancel.
- Footsteps.
- Jump and land.
- Dimension switch (two distinct tones).
- Crystal pickup.
- Checkpoint activation.
- Hazard warning and hit.
- Portal activation.
- Level completion.

Load audio lazily or after the first user gesture to comply with mobile browser audio policies. Include mute and separate volume controls.

## Save system
- Save only stable milestones: level unlock, level completion, settings and best grade.
- Include a save version and safe defaults.
- Handle unavailable or blocked localStorage gracefully.
- Never store personal information.

## Testing matrix
Test:
- Android Chrome on a lower/mid/high device.
- Landscape and device rotation.
- Touch held down, quick taps and simultaneous move+jump.
- Browser tab background/resume.
- Refresh during menu and after level completion.
- Audio permission on first tap.
- 30-minute thermal/performance session.
- Low-memory reload and save recovery.

## Security and reliability
- Do not collect unnecessary personal data.
- Avoid remote gameplay dependencies.
- Pin library versions.
- Keep external assets licensed for commercial use.
- Validate level data before loading.
- Provide graceful error UI if WebGL is unavailable.
