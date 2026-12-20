# GAME DESIGN DOCUMENT (GDD)
## INVICTUS — SHADOW SHIFT

## 1. High concept
A mysterious world exists in two overlapping dimensions: Light and Shadow. The player explores ancient floating ruins and changes dimensions to reveal platforms, remove barriers and solve spatial puzzles. The central mechanic must be understandable within seconds and remain interesting through increasingly clever combinations.

**Player fantasy:** I can see and manipulate two versions of the same world.

**One-sentence pitch:** A 3D platform-puzzle adventure where a single button changes the world beneath your feet.

## 2. Design pillars
1. **Readable at a glance:** active platforms, hazards and interactables must be visually distinct.
2. **Responsive movement:** movement and jumping should feel precise before the game adds difficult puzzles.
3. **Dimension switching is meaningful:** every switch should reveal a route, change a hazard or create a decision.
4. **Fair challenge:** teach a mechanic safely before combining it with another mechanic.
5. **Short, satisfying levels:** target 3–6 minutes per level in the first campaign.
6. **Mobile-first performance:** stable frame rate and clear touch controls on mid-range Android devices.

## 3. Target audience and session design
- Broad audience for accessible platformers and puzzle adventures.
- Beginner-friendly first levels; challenge increases gradually.
- Typical session: one or two levels, around 5–15 minutes.
- No energy timers, forced streaks, punitive daily systems or pay-to-win upgrades.
- Save checkpoints and level completion locally on the device.

## 4. Core gameplay loop
1. Observe the environment.
2. Identify which dimension contains the needed route.
3. Move, jump and switch dimensions.
4. Avoid hazards and solve the level's central puzzle.
5. Collect optional energy crystals.
6. Activate the exit portal.
7. Earn a completion grade and unlock the next level.

## 5. Controls
### Landscape mobile
- Left virtual button / left screen zone: move left.
- Right virtual button / right screen zone: move right.
- Jump button: jump; optional hold gives a small, capped variable-height jump.
- Shift button: switch Light/Shadow.
- Pause button: pause and settings.

### Keyboard during development
- A / Left Arrow: move left.
- D / Right Arrow: move right.
- Space / W / Up Arrow: jump.
- E: switch dimension.
- Escape: pause.

### Control rules
- Use forgiving coyote time (about 100 ms) and jump buffering (about 120 ms).
- Do not let the shift button accidentally trigger twice from one touch.
- Provide remapping or left-handed layout later.
- All actions must be possible without precise multi-finger gestures.

## 6. Dimension system
Each level contains three platform categories:
- `BOTH`: exists in both dimensions.
- `LIGHT`: exists only in Light.
- `SHADOW`: exists only in Shadow.

Switching dimensions:
- Toggles active dimension.
- Changes environment lighting, fog, ambience and selected VFX.
- Shows a brief transition cue and plays a distinct sound.
- Must never leave the player unsupported inside a platform. If a switch would remove the platform directly under the player, either reject the switch with a clear cue or provide a short grace/transition rule. Preferred rule for the first release: **reject unsafe switches** and show a subtle red pulse.

Dimension switching should not be a simple colour filter. Platform collision, doors, bridges and selected hazards must actually change.

## 7. Player movement
Required:
- Horizontal movement with acceleration and friction.
- Grounded detection.
- Jump impulse and gravity.
- Landing collision.
- Fall detection and checkpoint respawn.
- Optional moving platform support in later milestone.
- Animation state machine: idle, run, jump-rise, fall, land, shift, hurt, celebrate.

Tuning targets (starting values, not final truths):
- Horizontal top speed: 5.0–6.0 world units/second.
- Time to reach top speed: 0.15–0.25 seconds.
- Jump height: enough to clear a standard gap, but not skip intended puzzle routes.
- Coyote time: 0.10 seconds.
- Jump buffer: 0.12 seconds.
- Respawn: under 2 seconds after falling.

Tune using real device playtests rather than assuming these values are final.

## 8. Puzzle and hazard systems
Initial mechanics:
- Dimension platforms: appear only in one dimension.
- Phase gates: block one dimension and open in the other.
- Energy switches: activate a bridge or door.
- Moving platforms: optional after the base movement is stable.
- Timed hazard: a predictable pulse or sweep with clear warning.
- Checkpoints: respawn the player at a safe platform.

Rules:
- Every hazard needs a readable warning.
- Do not combine a new mechanic with a narrow jump on its first appearance.
- Avoid unavoidable damage or blind jumps.
- Provide a safe space after each difficult sequence.

## 9. Collectibles and progression
- Energy crystals are optional collectibles.
- Crystals can unlock cosmetic trails, character colours or lore entries.
- Level completion unlocks the next level.
- Local save stores unlocked level, settings and best completion score.
- No paid power that makes a puzzle easier or gives a competitive advantage.
- A player should be able to finish the campaign without purchases.

Suggested completion grade:
- Bronze: reach the portal.
- Silver: reach the portal and collect at least half the crystals.
- Gold: collect all crystals and finish within the optional time target.
Time targets must be generous and optional; do not make the game stressful.

## 10. Campaign structure: first 10 levels
| Level | Name | Main teaching goal | New mechanic |
|---|---|---|---|
| 1 | The First Split | Learn movement, jump and switch | Light/Shadow platforms |
| 2 | Broken Causeway | Switch before a gap | Paired platforms |
| 3 | The Quiet Gate | Read a phase gate | Dimension gate |
| 4 | Crystal Signal | Collect and activate | Energy switch |
| 5 | Moving Memory | Follow a safe moving route | Moving platform |
| 6 | The Watcher | Read hazard timing | Telegraphing hazard |
| 7 | Split Decision | Combine two mechanics | Gate + platforms |
| 8 | The Deep Fold | Use checkpoints | Longer traversal |
| 9 | False Horizon | Observe before committing | Multi-step puzzle |
| 10 | The Twin Core | Final exam of learned mechanics | Multi-stage finale |

Level design rule: introduce one main idea, let the player practise it, then combine it with a previously learned idea.

## 11. Narrative premise
The world was once held together by a device called the Meridian Core. A failed experiment split its structure into Light and Shadow. The protagonist, a nameless Wayfinder, can perceive both versions. Their goal is to restore the Meridian Core by reaching the ten fractured sanctums.

Keep narrative delivery light: environmental clues, short intro cards and occasional one-line messages. Do not interrupt movement with long cutscenes.

## 12. User interface
HUD:
- INVICTUS mark (small, non-intrusive).
- Crystal count.
- Current dimension label and icon.
- Pause button.
- Optional objective prompt.

Menus:
- Title screen.
- Level select.
- Pause/settings.
- Level complete.
- Retry/checkpoint screen.

Accessibility:
- High-contrast active-dimension indicator (not colour alone).
- Adjustable camera sensitivity if camera control is introduced.
- Separate music and SFX sliders.
- Haptic feedback toggle.
- Text size options for important prompts.

## 13. Monetization principles
For a first release, prioritize a complete and enjoyable game.
Possible later options:
- One-time premium unlock.
- Optional rewarded ad for a cosmetic bonus or an extra hint, never required to progress.
- Cosmetic-only character trails or skins.
Avoid forced ads between every level, paid lives, loot boxes and pay-to-win boosts.

## 14. First playable acceptance criteria
The prototype is accepted when:
- It loads on a target Android browser.
- Player can move, jump, land and respawn reliably.
- Dimension switching changes collision and visibility correctly.
- Unsafe switching cannot cause unfair falls.
- At least one complete level can be finished.
- Pause and resume work.
- Progress persists after refresh.
- No fatal console errors during a 10-minute play session.
- Touch controls work in landscape on a physical phone.
