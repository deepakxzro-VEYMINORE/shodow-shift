import { Dimension } from "../config/gameConfig.js";
import { createPlatformEntity } from "../world/Platform.js";
import { CheckpointManager } from "../world/CheckpointManager.js";
import { Portal } from "../world/Portal.js";
import { CollectibleSystem } from "../systems/CollectibleSystem.js";
import { EnergySwitchSystem } from "../systems/EnergySwitchSystem.js";
import { HazardSystem } from "../systems/HazardSystem.js";
import { EnemySystem } from "../enemies/EnemySystem.js";

export function validateLevelData(level) {
  if (!level || typeof level !== "object") {
    throw new Error("Invalid level object.");
  }
  if (!level.spawn || typeof level.spawn.x !== "number" || typeof level.spawn.y !== "number") {
    throw new Error(`Level ${level.id || "?"} is missing a valid spawn point.`);
  }
  if (!level.exit || typeof level.exit.x !== "number" || typeof level.exit.y !== "number") {
    throw new Error(`Level ${level.id || "?"} is missing a valid exit portal.`);
  }
  if (!Array.isArray(level.platforms) || level.platforms.length === 0) {
    throw new Error(`Level ${level.id || "?"} must define at least one platform.`);
  }
}

export function loadLevel(levelDef, worldGroup) {
  validateLevelData(levelDef);

  const initialDimension = levelDef.initialDimension || Dimension.LIGHT;
  const entities = levelDef.platforms.map((p) => createPlatformEntity(p, worldGroup));

  const checkpoints = new CheckpointManager(worldGroup, levelDef.spawn, initialDimension);
  for (const cp of levelDef.checkpoints || []) {
    checkpoints.addCheckpoint(cp);
  }

  const portal = new Portal(worldGroup, levelDef.exit);
  const collectibles = new CollectibleSystem(worldGroup, levelDef.crystals || []);
  const switches = new EnergySwitchSystem(worldGroup, levelDef.switches || []);
  const hazards = new HazardSystem(worldGroup, levelDef.hazards || []);
  const enemies = new EnemySystem(worldGroup, levelDef.enemies || []);

  return {
    meta: levelDef,
    initialDimension,
    entities,
    checkpoints,
    portal,
    collectibles,
    switches,
    hazards,
    enemies,
    prompts: levelDef.prompts || []
  };
}
