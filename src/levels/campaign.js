import { Dimension } from "../config/gameConfig.js";
import { EnemyType } from "../enemies/EnemySystem.js";

/**
 * 10-Level 3D Campaign aligned with Section 7 of the Master Development Instruction.
 * Platform top surface = y + 0.36 (for default height 0.72).
 */
export const CAMPAIGN_LEVELS = [
  {
    id: 1,
    name: "Awakening",
    subtitle: "Movement, jumping, camera & your first Shift",
    objective: "Reach the Exit Portal",
    initialDimension: Dimension.LIGHT,
    parTime: 50,
    completionLine: "First fracture crossed.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 33, y: 1.56, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.5, depth: 4.5, dimension: Dimension.BOTH },
      { x: 9.0, y: 0.5, z: 1.2, width: 4.4, depth: 4.0, dimension: Dimension.LIGHT },
      { x: 15.2, y: 0.8, z: 0, width: 5.8, depth: 4.6, dimension: Dimension.BOTH },
      { x: 21.6, y: 1.0, z: -1.4, width: 4.6, depth: 4.0, dimension: Dimension.SHADOW },
      { x: 27.4, y: 1.2, z: 0, width: 4.2, depth: 4.0, dimension: Dimension.LIGHT },
      { x: 33.0, y: 1.2, z: 0, width: 5.2, depth: 4.8, dimension: Dimension.BOTH }
    ],
    crystals: [
      { x: 9.0, y: 1.65, z: 1.2, dimension: Dimension.LIGHT },
      { x: 21.6, y: 2.15, z: -1.4, dimension: Dimension.SHADOW },
      { x: 27.4, y: 2.35, z: 0, dimension: Dimension.LIGHT },
      { x: 15.2, y: 2.3, z: -1.7, dimension: Dimension.SHADOW, hidden: true }
    ],
    checkpoints: [{ x: 15.2, y: 1.16, z: 0, dimension: Dimension.BOTH }],
    prompts: [
      { minX: -2, maxX: 4.5, text: "Move in 3D (WASD / Joystick), drag view to look, Space to jump." },
      { minX: 6.5, maxX: 12, text: "Leap onto the cyan Light platform." },
      { minX: 12.5, maxX: 18, text: "Press Q (or tap SHIFT) to enter the Shadow World!" },
      { minX: 24.5, maxX: 30, text: "Shift back to Light and enter the Meridian Portal." }
    ]
  },

  {
    id: 2,
    name: "The First Shift",
    subtitle: "Dimension-only platforms & timing",
    objective: "Cross alternating Light & Shadow bridges",
    initialDimension: Dimension.LIGHT,
    parTime: 60,
    completionLine: "You are learning to read both worlds.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 39, y: 2.36, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1, y: 0, z: 0, width: 6.5, depth: 4.4, dimension: Dimension.BOTH },
      { x: 7.4, y: 0.4, z: 1.6, width: 4.0, depth: 3.8, dimension: Dimension.LIGHT },
      { x: 13.2, y: 0.8, z: 0, width: 5.0, depth: 4.4, dimension: Dimension.BOTH },
      { x: 19.0, y: 1.2, z: -1.8, width: 4.0, depth: 3.8, dimension: Dimension.SHADOW },
      { x: 24.8, y: 1.6, z: 0, width: 4.8, depth: 4.4, dimension: Dimension.BOTH },
      { x: 30.6, y: 1.9, z: 1.5, width: 3.8, depth: 3.6, dimension: Dimension.LIGHT },
      { x: 34.2, y: 2.5, z: 0, width: 2.8, depth: 3.4, dimension: Dimension.SHADOW },
      { x: 39.0, y: 2.0, z: 0, width: 5.4, depth: 4.8, dimension: Dimension.BOTH }
    ],
    crystals: [
      { x: 7.4, y: 1.6, z: 1.6, dimension: Dimension.LIGHT },
      { x: 19.0, y: 2.4, z: -1.8, dimension: Dimension.SHADOW },
      { x: 34.2, y: 3.7, z: 0, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 13.2, y: 1.16, z: 0, dimension: Dimension.BOTH },
      { x: 24.8, y: 1.96, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: -1, maxX: 4.5, text: "Preview translucent outlines ahead before jumping." },
      { minX: 10.5, maxX: 16, text: "Switch to Shadow on solid stone, or mid-air with double-jump!" }
    ]
  },

  {
    id: 3,
    name: "Broken Path",
    subtitle: "Gaps, ferries & careful jumps",
    objective: "Ride moving ferries across the chasm",
    initialDimension: Dimension.LIGHT,
    parTime: 70,
    completionLine: "Balance across broken stone.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 43, y: 1.96, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.0, depth: 4.4, dimension: Dimension.BOTH },
      { type: "moving", x: 9.2, y: 0.3, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.BOTH, moveAxis: "x", moveRange: 2.5, moveSpeed: 1.1 },
      { x: 16.5, y: 0.7, z: 0, width: 5.4, depth: 4.6, dimension: Dimension.BOTH },
      { type: "moving", x: 22.8, y: 1.1, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.LIGHT, moveAxis: "z", moveRange: 2.6, moveSpeed: 1.25 },
      { x: 29.0, y: 1.4, z: 0, width: 5.0, depth: 4.6, dimension: Dimension.BOTH },
      { type: "falling", x: 35.2, y: 1.5, z: 0, width: 3.2, depth: 3.4, dimension: Dimension.SHADOW },
      { x: 42.5, y: 1.6, z: 0, width: 5.4, depth: 4.8, dimension: Dimension.BOTH }
    ],
    crystals: [
      { x: 9.2, y: 1.55, z: 0, dimension: Dimension.BOTH },
      { x: 22.8, y: 2.3, z: 2.4, dimension: Dimension.LIGHT },
      { x: 35.2, y: 2.7, z: 0, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 16.5, y: 1.06, z: 0, dimension: Dimension.BOTH },
      { x: 29.0, y: 1.76, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 14, maxX: 19.5, text: "Watch the Light ferry glide across depth (Z-axis)." },
      { minX: 27, maxX: 32, text: "Shadow slabs ahead tremble and fall—keep moving!" }
    ]
  },

  {
    id: 4,
    name: "The Forgotten Temple",
    subtitle: "Environmental puzzles & phase gates",
    objective: "Open phase gates & activate the temple switch",
    initialDimension: Dimension.LIGHT,
    parTime: 80,
    completionLine: "A wall in one world is a doorway in another.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 41, y: 1.76, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 2, y: 0, z: 0, width: 8.2, depth: 4.6, dimension: Dimension.BOTH },
      { type: "gate", x: 5.2, y: 2.0, z: 0, width: 0.9, height: 3.2, depth: 4.6, dimension: Dimension.LIGHT },
      { x: 10.8, y: 0.5, z: 0, width: 5.6, depth: 4.8, dimension: Dimension.BOTH },
      { x: 10.8, y: 2.0, z: -2.2, width: 3.2, depth: 3.0, dimension: Dimension.LIGHT },
      { x: 17.2, y: 1.0, z: 0, width: 5.4, depth: 4.6, dimension: Dimension.BOTH },
      { x: 17.2, y: 2.4, z: 2.0, width: 3.4, depth: 3.2, dimension: Dimension.SHADOW },
      {
        id: "temple_bridge",
        type: "bridge",
        x: 24.0,
        y: 1.2,
        z: 0,
        width: 5.4,
        depth: 3.8,
        dimension: Dimension.BOTH,
        requiresSwitch: true,
        switchId: "sw_temple"
      },
      { x: 30.8, y: 1.4, z: 0, width: 5.6, depth: 4.8, dimension: Dimension.BOTH },
      { type: "gate", x: 31.2, y: 3.3, z: 0, width: 0.9, height: 3.2, depth: 4.8, dimension: Dimension.SHADOW },
      { x: 40.5, y: 1.4, z: 0, width: 5.6, depth: 4.8, dimension: Dimension.BOTH }
    ],
    switches: [{ id: "sw_temple", x: 17.2, y: 2.76, z: 2.0, dimension: Dimension.SHADOW }],
    crystals: [
      { x: 10.8, y: 3.2, z: -2.2, dimension: Dimension.LIGHT, hidden: true },
      { x: 24.0, y: 2.4, z: 0, dimension: Dimension.BOTH },
      { x: 35.8, y: 2.8, z: 0, dimension: Dimension.LIGHT }
    ],
    checkpoints: [
      { x: 15.2, y: 1.36, z: 0, dimension: Dimension.BOTH },
      { x: 29.2, y: 1.76, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 0, maxX: 5.8, text: "Phase Gates block one world—shift to Shadow to pass through." },
      { minX: 14.5, maxX: 20, text: "Reach the Shadow balcony to trigger the Temple Bridge switch." }
    ]
  },

  {
    id: 5,
    name: "Shadow Trap",
    subtitle: "Hazards & dimension-specific traps",
    objective: "Evade telegraphed pulse emitters & sweepers",
    initialDimension: Dimension.LIGHT,
    parTime: 85,
    completionLine: "The ruins speak before they strike.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 44, y: 1.76, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.2, depth: 4.6, dimension: Dimension.BOTH },
      { x: 10.0, y: 0.3, z: 0, width: 7.0, depth: 4.8, dimension: Dimension.BOTH },
      { x: 18.2, y: 0.8, z: 0, width: 5.4, depth: 4.6, dimension: Dimension.BOTH },
      { x: 25.6, y: 1.2, z: 0, width: 6.0, depth: 4.8, dimension: Dimension.LIGHT },
      { x: 33.0, y: 1.4, z: 0, width: 6.2, depth: 4.8, dimension: Dimension.BOTH },
      { type: "timed", x: 38.6, y: 1.6, z: 0, width: 3.4, depth: 3.4, dimension: Dimension.SHADOW, period: 4.4, onRatio: 0.65 },
      { x: 43.8, y: 1.4, z: 0, width: 5.4, depth: 4.8, dimension: Dimension.BOTH }
    ],
    hazards: [
      { type: "pulse", x: 10.0, y: 0.66, z: 0, width: 2.2, depth: 4.2, dimension: Dimension.BOTH, period: 3.2, phase: 0 },
      { type: "pulse", x: 25.6, y: 1.56, z: 0, width: 2.0, depth: 4.2, dimension: Dimension.LIGHT, period: 2.9, phase: 1.1 },
      { type: "sweeper", x: 33.0, y: 2.7, z: 0, axis: "z", range: 1.8, speed: 1.9, dimension: Dimension.LIGHT }
    ],
    crystals: [
      { x: 10.0, y: 2.4, z: 0, dimension: Dimension.BOTH },
      { x: 25.6, y: 3.0, z: 0, dimension: Dimension.LIGHT },
      { x: 38.6, y: 2.8, z: 0, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 18.2, y: 1.16, z: 0, dimension: Dimension.BOTH },
      { x: 30.8, y: 1.76, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 5, maxX: 12, text: "Wait for amber warning flashes to clear before crossing." },
      { minX: 29, maxX: 35, text: "Shift to Shadow to phase past the Light sweeper orb!" }
    ]
  },

  {
    id: 6,
    name: "Crystal Energy",
    subtitle: "Collect all 4 energy crystals to unlock the Portal",
    objective: "Collect all 4 Energy Crystals to unlock the Exit Portal",
    initialDimension: Dimension.LIGHT,
    parTime: 95,
    completionLine: "The Meridian resonates with gathered light.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 45, y: 1.96, z: 0, dimension: Dimension.BOTH, requiresAllCrystals: true },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.2, depth: 4.6, dimension: Dimension.BOTH },
      // Crystal 1 north branch
      { x: 9.5, y: 0.5, z: -2.6, width: 4.4, depth: 3.8, dimension: Dimension.LIGHT },
      // Crystal 2 south branch
      { x: 9.5, y: 0.5, z: 2.6, width: 4.4, depth: 3.8, dimension: Dimension.SHADOW },
      { x: 17.5, y: 0.9, z: 0, width: 5.8, depth: 5.0, dimension: Dimension.BOTH },
      { type: "moving", x: 24.5, y: 1.2, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.LIGHT, moveAxis: "y", moveRange: 1.2, moveSpeed: 1.25 },
      { x: 31.5, y: 1.6, z: 0, width: 5.6, depth: 4.8, dimension: Dimension.BOTH },
      { x: 38.0, y: 2.0, z: -2.0, width: 4.2, depth: 3.8, dimension: Dimension.SHADOW },
      { x: 44.6, y: 1.6, z: 0, width: 5.8, depth: 5.0, dimension: Dimension.BOTH }
    ],
    hazards: [
      { type: "pulse", x: 31.5, y: 1.96, z: 0, width: 2.0, depth: 4.2, dimension: Dimension.BOTH, period: 3.1, phase: 0.4 }
    ],
    crystals: [
      { x: 9.5, y: 1.7, z: -2.6, dimension: Dimension.LIGHT },
      { x: 9.5, y: 1.7, z: 2.6, dimension: Dimension.SHADOW },
      { x: 24.5, y: 3.2, z: 0, dimension: Dimension.LIGHT },
      { x: 38.0, y: 3.2, z: -2.0, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 17.5, y: 1.26, z: 0, dimension: Dimension.BOTH },
      { x: 33.4, y: 1.96, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: -1, maxX: 6, text: "The Exit Portal is sealed! Gather all 4 Crystals across both worlds." },
      { minX: 40, maxX: 47, text: "Return with every crystal to ignite the Portal." }
    ]
  },

  {
    id: 7,
    name: "The Moving World",
    subtitle: "Moving platforms & multi-dimension traversal",
    objective: "Chain moving ferries across Light and Shadow",
    initialDimension: Dimension.SHADOW,
    parTime: 100,
    completionLine: "Nothing stands still between realities.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 49, y: 2.36, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.0, depth: 4.6, dimension: Dimension.BOTH },
      { type: "moving", x: 9.2, y: 0.5, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.SHADOW, moveAxis: "x", moveRange: 2.4, moveSpeed: 1.2 },
      { x: 16.5, y: 0.9, z: 0, width: 5.4, depth: 4.6, dimension: Dimension.BOTH },
      { type: "moving", x: 23.2, y: 1.4, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.LIGHT, moveAxis: "z", moveRange: 2.4, moveSpeed: 1.3 },
      { type: "moving", x: 29.5, y: 1.8, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.BOTH, moveAxis: "y", moveRange: 1.0, moveSpeed: 1.3 },
      { x: 36.0, y: 2.0, z: 0, width: 5.6, depth: 4.8, dimension: Dimension.BOTH },
      { type: "gate", x: 36.2, y: 3.9, z: 0, width: 0.9, height: 3.2, depth: 4.8, dimension: Dimension.SHADOW },
      { type: "moving", x: 42.5, y: 2.0, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.LIGHT, moveAxis: "x", moveRange: 2.2, moveSpeed: 1.2 },
      { x: 48.8, y: 2.0, z: 0, width: 5.4, depth: 4.8, dimension: Dimension.BOTH }
    ],
    hazards: [
      { type: "sweeper", x: 36.0, y: 3.4, z: 0, axis: "z", range: 1.8, speed: 1.9, dimension: Dimension.LIGHT }
    ],
    crystals: [
      { x: 9.2, y: 1.7, z: 0, dimension: Dimension.SHADOW },
      { x: 23.2, y: 2.6, z: -2.2, dimension: Dimension.LIGHT },
      { x: 29.5, y: 3.4, z: 0, dimension: Dimension.BOTH },
      { x: 42.5, y: 3.2, z: 0, dimension: Dimension.LIGHT }
    ],
    checkpoints: [
      { x: 16.5, y: 1.26, z: 0, dimension: Dimension.BOTH },
      { x: 34.4, y: 2.36, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 14, maxX: 19, text: "Shift to Light to board the transverse Z-ferry." }
    ]
  },

  {
    id: 8,
    name: "The Lost Guardian",
    subtitle: "Shadow Walkers, Watchers & the Sanctum Guardian",
    objective: "Outsmart or stomp the Lost Guardian to claim the Portal",
    initialDimension: Dimension.LIGHT,
    parTime: 110,
    completionLine: "Even the stone sentinels yield to the Wayfinder.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 48, y: 2.16, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.2, depth: 4.8, dimension: Dimension.BOTH },
      { x: 10.5, y: 0.4, z: 0, width: 8.2, depth: 5.2, dimension: Dimension.BOTH },
      { x: 19.8, y: 0.9, z: 0, width: 6.4, depth: 5.0, dimension: Dimension.SHADOW },
      { x: 28.4, y: 1.4, z: 0, width: 7.6, depth: 5.6, dimension: Dimension.BOTH },
      // Guardian Arena
      { x: 39.5, y: 1.8, z: 0, width: 11.5, depth: 9.0, dimension: Dimension.BOTH },
      { x: 48.2, y: 1.8, z: 0, width: 4.8, depth: 4.8, dimension: Dimension.BOTH }
    ],
    enemies: [
      { type: EnemyType.WALKER, x: 10.5, y: 0.76, z: 0, patrolRange: 2.8, dimension: Dimension.BOTH },
      { type: EnemyType.WATCHER, x: 19.8, y: 1.26, z: 0, patrolRange: 2.2, dimension: Dimension.SHADOW },
      { type: EnemyType.GUARDIAN, x: 39.5, y: 2.16, z: 0, patrolRange: 3.4, dimension: Dimension.BOTH }
    ],
    crystals: [
      { x: 10.5, y: 2.2, z: -1.8, dimension: Dimension.BOTH },
      { x: 19.8, y: 2.5, z: 1.8, dimension: Dimension.SHADOW },
      { x: 28.4, y: 2.8, z: 0, dimension: Dimension.LIGHT },
      { x: 39.5, y: 3.6, z: -3.2, dimension: Dimension.BOTH, hidden: true }
    ],
    checkpoints: [
      { x: 14.0, y: 0.76, z: 0, dimension: Dimension.BOTH },
      { x: 28.4, y: 1.76, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 5, maxX: 13, text: "Jump onto a Shadow Walker from above to defeat it!" },
      { minX: 33, maxX: 43, text: "Wait for the Guardian's shockwave recovery, then stomp its crown twice." }
    ]
  },

  {
    id: 9,
    name: "The Final Gate",
    subtitle: "Multi-stage spatial puzzle",
    objective: "Power both twin switches to unlock the Final Gate",
    initialDimension: Dimension.LIGHT,
    parTime: 120,
    completionLine: "Two halves of a forgotten key, unified.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 54, y: 2.56, z: 0, dimension: Dimension.BOTH },
    platforms: [
      { x: 1.5, y: 0, z: 0, width: 7.2, depth: 4.8, dimension: Dimension.BOTH },
      { x: 9.2, y: 0.5, z: 0, width: 5.2, depth: 4.6, dimension: Dimension.LIGHT },
      // Decoy high ledge with hidden crystal
      { x: 15.2, y: 2.2, z: -2.4, width: 3.6, depth: 3.4, dimension: Dimension.LIGHT },
      // True lower path
      { x: 15.5, y: 0.4, z: 1.4, width: 5.0, depth: 4.2, dimension: Dimension.SHADOW },
      { x: 22.8, y: 0.8, z: 0, width: 7.0, depth: 5.8, dimension: Dimension.BOTH },
      // Switch A balcony (Light)
      { x: 22.8, y: 2.2, z: -3.2, width: 3.4, depth: 3.2, dimension: Dimension.LIGHT },
      // Switch B balcony (Shadow)
      { x: 22.8, y: 2.2, z: 3.2, width: 3.4, depth: 3.2, dimension: Dimension.SHADOW },
      {
        id: "gate_bridge_1",
        type: "bridge",
        x: 30.2,
        y: 1.1,
        z: 0,
        width: 4.4,
        depth: 3.8,
        dimension: Dimension.LIGHT,
        requiresSwitch: true,
        switchId: "sw_9a"
      },
      {
        id: "gate_bridge_2",
        type: "bridge",
        x: 35.6,
        y: 1.4,
        z: 0,
        width: 4.4,
        depth: 3.8,
        dimension: Dimension.SHADOW,
        requiresSwitch: true,
        switchId: "sw_9b"
      },
      { x: 42.6, y: 1.7, z: 0, width: 6.4, depth: 5.2, dimension: Dimension.BOTH },
      { type: "gate", x: 43.2, y: 3.6, z: 0, width: 0.9, height: 3.2, depth: 5.2, dimension: Dimension.LIGHT },
      { type: "falling", x: 48.2, y: 2.0, z: 0, width: 3.2, depth: 3.4, dimension: Dimension.SHADOW },
      { x: 53.8, y: 2.2, z: 0, width: 5.6, depth: 5.0, dimension: Dimension.BOTH }
    ],
    switches: [
      { id: "sw_9a", x: 22.8, y: 2.56, z: -3.2, dimension: Dimension.LIGHT },
      { id: "sw_9b", x: 22.8, y: 2.56, z: 3.2, dimension: Dimension.SHADOW }
    ],
    enemies: [
      { type: EnemyType.WATCHER, x: 42.0, y: 2.06, z: 0, patrolRange: 2.2, dimension: Dimension.BOTH }
    ],
    hazards: [
      { type: "pulse", x: 21.8, y: 1.16, z: 0, width: 2.0, depth: 4.4, dimension: Dimension.BOTH, period: 3.1, phase: 0 }
    ],
    crystals: [
      { x: 15.2, y: 3.4, z: -2.4, dimension: Dimension.LIGHT, hidden: true },
      { x: 30.2, y: 2.3, z: 0, dimension: Dimension.LIGHT },
      { x: 35.6, y: 2.6, z: 0, dimension: Dimension.SHADOW },
      { x: 48.2, y: 3.2, z: 0, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 20.6, y: 1.16, z: 0, dimension: Dimension.BOTH },
      { x: 40.6, y: 2.06, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: 19, maxX: 26, text: "Activate both north (Light) & south (Shadow) switches to bridge the Gate." }
    ]
  },

  {
    id: 10,
    name: "The Shadow Core",
    subtitle: "Multi-stage finale & the Final Guardian",
    objective: "Defeat the Final Guardian and restore the Meridian Core",
    initialDimension: Dimension.LIGHT,
    parTime: 150,
    completionLine: "The world was never one thing. It was always a choice.",
    spawn: { x: 0, y: 0.4, z: 0 },
    exit: { x: 64, y: 2.96, z: 0, dimension: Dimension.BOTH, requiresBossDefeated: true },
    platforms: [
      // Stage 1: Alternating bridges & Watcher
      { x: 1.5, y: 0, z: 0, width: 7.0, depth: 4.8, dimension: Dimension.BOTH },
      { x: 8.8, y: 0.5, z: 0, width: 4.0, depth: 3.8, dimension: Dimension.LIGHT },
      { x: 14.5, y: 0.9, z: 0, width: 4.2, depth: 3.8, dimension: Dimension.SHADOW },
      { x: 20.6, y: 1.2, z: 0, width: 5.8, depth: 4.8, dimension: Dimension.BOTH },
      { type: "gate", x: 21.0, y: 3.1, z: 0, width: 0.9, height: 3.2, depth: 4.8, dimension: Dimension.SHADOW },

      // Stage 2: Moving ferry + Timed platform + Energy Switch
      { type: "moving", x: 27.6, y: 1.5, z: 0, width: 3.6, depth: 3.6, dimension: Dimension.LIGHT, moveAxis: "x", moveRange: 2.2, moveSpeed: 1.25 },
      { x: 34.4, y: 1.8, z: 0, width: 5.8, depth: 5.0, dimension: Dimension.BOTH },
      { x: 34.4, y: 3.2, z: -2.4, width: 3.2, depth: 3.0, dimension: Dimension.SHADOW },
      {
        id: "core_bridge",
        type: "bridge",
        x: 41.4,
        y: 2.0,
        z: 0,
        width: 5.2,
        depth: 3.8,
        dimension: Dimension.BOTH,
        requiresSwitch: true,
        switchId: "sw_core"
      },

      // Stage 3: Final Guardian Arena + Core Portal Pedestal
      { x: 52.5, y: 2.2, z: 0, width: 13.5, depth: 11.5, dimension: Dimension.BOTH },
      { x: 52.5, y: 3.8, z: -4.2, width: 3.2, depth: 2.8, dimension: Dimension.LIGHT },
      { x: 52.5, y: 3.8, z: 4.2, width: 3.2, depth: 2.8, dimension: Dimension.SHADOW },
      { x: 63.6, y: 2.6, z: 0, width: 6.0, depth: 5.2, dimension: Dimension.BOTH }
    ],
    switches: [{ id: "sw_core", x: 34.4, y: 3.56, z: -2.4, dimension: Dimension.SHADOW }],
    hazards: [
      { type: "pulse", x: 19.2, y: 1.56, z: 0, width: 1.8, depth: 4.2, dimension: Dimension.BOTH, period: 3.0, phase: 0 },
      { type: "sweeper", x: 41.4, y: 3.4, z: 0, axis: "z", range: 1.8, speed: 2.0, dimension: Dimension.LIGHT }
    ],
    enemies: [
      { type: EnemyType.WALKER, x: 14.5, y: 1.26, z: 0, patrolRange: 1.4, dimension: Dimension.SHADOW },
      { type: EnemyType.FINAL_GUARDIAN, x: 52.5, y: 2.56, z: 0, patrolRange: 4.2, dimension: Dimension.BOTH }
    ],
    crystals: [
      { x: 14.5, y: 2.2, z: 0, dimension: Dimension.SHADOW },
      { x: 27.6, y: 2.8, z: 0, dimension: Dimension.LIGHT },
      { x: 52.5, y: 5.0, z: -4.2, dimension: Dimension.LIGHT },
      { x: 52.5, y: 5.0, z: 4.2, dimension: Dimension.SHADOW }
    ],
    checkpoints: [
      { x: 22.4, y: 1.56, z: 0, dimension: Dimension.BOTH },
      { x: 36.2, y: 2.16, z: 0, dimension: Dimension.BOTH },
      { x: 47.0, y: 2.56, z: 0, dimension: Dimension.BOTH }
    ],
    prompts: [
      { minX: -1, maxX: 5, text: "Reach the Shadow Core and defeat the Final Guardian." },
      { minX: 31.5, maxX: 37, text: "Ascend to the Shadow balcony to unlock the Arena Bridge." },
      { minX: 46, maxX: 59, text: "Dodge the shockwave, wait for its Recovery glow, and stomp its core 3 times!" }
    ]
  }
];
