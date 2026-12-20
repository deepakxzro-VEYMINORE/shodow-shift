# ART, UI AND AUDIO BIBLE
## Visual identity
**Mood:** mysterious, elegant, adventurous, readable.  
**Style:** stylized-realistic 3D; handcrafted shapes; restrained glow.  
**Avoid:** excessive bloom, noisy textures, tiny unreadable UI, photorealistic assets that hurt performance.

## Colour language
| Role | Light dimension | Shadow dimension |
|---|---|---|
| Main | Ice cyan `#66EAFF` | Violet `#B77BFF` |
| Secondary | Deep teal `#17485B` | Aubergine `#38204F` |
| Highlight | Silver `#D8F5FF` | Magenta `#E0A0FF` |
| Neutral | Slate `#34415F` | Charcoal `#171326` |

Colour must not be the only signal. Use different platform symbols, edge patterns and dimension icons.

## Player character
- Silhouette: compact hooded Wayfinder, easy to read at mobile scale.
- Face: mostly hidden; one subtle glowing eye/visor detail.
- Outfit: layered travel gear, practical boots, small scarf or sash.
- Palette: charcoal/navy with one warm accent and dimension-reactive trim.
- Rig: humanoid skeleton with separate head, torso, arms and legs.
- Required animations: idle, walk/run, jump start, rise, fall, land, switch, hurt, victory.
- Avoid excessive cloth simulation; use simple bones or baked animation.

## Environment kit
Build modular kits:
- Floating stone platform: small, medium and long.
- Broken edge platform.
- Light-only platform.
- Shadow-only platform.
- Both-dimension platform.
- Ancient arch and gate.
- Portal frame.
- Crystal cluster.
- Checkpoint obelisk.
- Background ruins and floating rock silhouettes.

## VFX
- Dimension shift: short expanding ring, subtle chromatic ripple and particle drift.
- Light world: cyan motes and soft upward particles.
- Shadow world: violet wisps and restrained distortion.
- Crystal pickup: small burst and quick HUD feedback.
- Checkpoint: vertical beam and ring pulse.
- Hazard warning: clear flashing edge or floor marker.

Keep effects brief and readable. Never obscure the landing area.

## Camera
- Third-person follow camera, slightly elevated.
- Smooth follow with limited lag.
- Keep player near lower-centre of screen so the player can see upcoming platforms.
- Avoid aggressive camera shake.
- Camera must not clip through large walls; add simple camera collision if levels require it.

## UI preferences
- Landscape layout.
- Dark translucent panels.
- Large touch targets (recommended 48–60 CSS px or larger).
- Strong text contrast.
- Minimal HUD: crystal count, dimension state, pause.
- Buttons have clear pressed/disabled states.
- Separate menu, pause, settings and level-complete screens.

## Audio identity
- Light dimension: airy, glassy, soft synth tones.
- Shadow dimension: low, warm, slightly granular synth tones.
- Shift sound: two-note transition with distinct direction.
- Environment: subtle wind, distant stone resonance, sparse ambience.
- Music: original ambient-electronic score; do not imitate a named artist or existing game soundtrack.

## Asset requirements
For every external model, texture, font or sound:
- Confirm commercial-use license.
- Keep a source/author/license record.
- Prefer GLB/GLTF models.
- Prefer compressed textures and short OGG/MP3 audio.
- Keep a consistent scale and pivot convention.
