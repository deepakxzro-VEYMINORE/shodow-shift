# INVICTUS — SHADOW SHIFT
## Project documentation pack

**Project ID:** SS-001  
**Studio:** INVICTUS  
**Document version:** 1.0  
**Genre:** 3D third-person action-platformer / puzzle adventure  
**Initial platform:** Android  
**Rendering approach:** Three.js / WebGL  
**Initial release scope:** 10 handcrafted levels, offline single-player

### What's inside
- `GAME_DESIGN_DOCUMENT.md` — vision, gameplay, systems, level plan, progression and success criteria.
- `TECHNICAL_PLAN.md` — architecture, modules, data structures, implementation order and performance.
- `ART_AND_AUDIO_BIBLE.md` — visual direction, character, environments, UI, VFX and sound preferences.
- `GAMEPLAY_SCRIPT.md` — opening sequence, tutorial beats, dialogue, level beats and narrative.
- `PRODUCTION_ROADMAP.md` — milestones, deliverables, testing and release checklist.

### Important production note
This is a design and implementation specification, not a claim that all listed systems are already implemented. Build in milestones and test each milestone on a real Android device. The first playable prototype should prove movement, jumping, collision and dimension switching before adding content.

### Current technical recommendation
For a phone-first workflow and a low-cost solo project, begin with a browser-based Three.js build that can be tested through a mobile browser and hosted as a static site. Keep gameplay offline after the page and game assets have loaded. If the project later needs native Android packaging, evaluate Capacitor or a native game engine after the prototype is stable.
