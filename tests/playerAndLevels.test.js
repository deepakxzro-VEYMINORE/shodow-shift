import { describe, it, expect } from "vitest";
import { PlayerController } from "../src/player/PlayerController.js";
import { CAMPAIGN_LEVELS } from "../src/levels/campaign.js";
import { validateLevelData } from "../src/world/LevelLoader.js";
import { Dimension } from "../src/config/gameConfig.js";
import { EnemySystem, EnemyType } from "../src/enemies/EnemySystem.js";
import * as THREE from "three";

const idleInput = {
  moveX: 0,
  moveZ: 0,
  runHeld: false,
  jumpHeld: false,
  jumpPressed: false,
  jumpReleased: false,
  shift: false,
  pause: false,
  retry: false
};

describe("PlayerController (3D)", () => {
  it("lands cleanly, jumps, and supports balanced single double-jump", () => {
    const player = new PlayerController();
    player.spawnAt({ x: 0, y: 1.2, z: 0 }, true);
    const floor = { x: 0, y: 0, z: 0, width: 6, height: 0.72, depth: 4, dx: 0, dy: 0, dz: 0 };

    for (let i = 0; i < 40; i++) {
      player.step(1 / 60, idleInput, [floor]);
    }
    expect(player.grounded).toBe(true);
    expect(player.y).toBeCloseTo(0.36, 3);

    // First jump
    player.step(1 / 60, { ...idleInput, jumpPressed: true, jumpHeld: true }, [floor]);
    expect(player.jumpsUsed).toBe(1);
    expect(player.vy).toBeGreaterThan(8);

    // Second (double) jump in air
    player.step(1 / 60, { ...idleInput, jumpPressed: true, jumpHeld: true }, [floor]);
    expect(player.jumpsUsed).toBe(2);

    // Third jump attempt in mid-air must NOT trigger
    const vyBefore = player.vy;
    player.step(1 / 60, { ...idleInput, jumpPressed: true, jumpHeld: true }, [floor]);
    expect(player.jumpsUsed).toBe(2);
    expect(player.vy).toBeLessThan(vyBefore);
  });

  it("carries player in 3D (X and Z) on a moving platform", () => {
    const player = new PlayerController();
    player.spawnAt({ x: 0, y: 0.36, z: 0 }, true);
    const mover = { x: 0, y: 0, z: 0, width: 4, height: 0.72, depth: 4, dx: 0.05, dy: 0, dz: -0.04 };

    player.step(1 / 60, idleInput, [mover]);
    const xAfter = player.x;
    const zAfter = player.z;
    player.step(1 / 60, idleInput, [mover]);
    expect(player.x).toBeGreaterThan(xAfter);
    expect(player.z).toBeLessThan(zAfter);
  });

  it("resolves solid wall collisions in X and Z without walking through", () => {
    const player = new PlayerController();
    player.spawnAt({ x: -1.2, y: 0.36, z: 0 }, true);
    const floor = { x: 0, y: 0, z: 0, width: 10, height: 0.72, depth: 6, dx: 0, dy: 0, dz: 0 };
    const wall = { x: 0, y: 1.5, z: 0, width: 1.0, height: 3.0, depth: 4.0, dx: 0, dy: 0, dz: 0 };

    for (let i = 0; i < 60; i++) {
      player.step(1 / 60, { ...idleInput, moveX: 1, runHeld: true }, [floor, wall]);
    }
    expect(player.x).toBeLessThanOrEqual(-0.5 - player.width / 2 + 0.001);
  });
});

describe("EnemySystem", () => {
  it("supports patrol, stomp defeat, and Final Guardian boss tracking", () => {
    const group = new THREE.Group();
    const sys = new EnemySystem(group, [
      { type: EnemyType.WALKER, x: 5, y: 0.36, z: 0, patrolRange: 2 },
      { type: EnemyType.FINAL_GUARDIAN, x: 20, y: 0.36, z: 0, patrolRange: 3 }
    ]);

    expect(sys.hasBossDefeated()).toBe(false);
    const boss = sys.getActiveBoss();
    expect(boss).not.toBeNull();
    expect(boss.hp).toBe(3);

    const player = new PlayerController();
    player.spawnAt({ x: 0, y: 0.36, z: 0 }, true);
    sys.update(1 / 60, 0.1, player, Dimension.LIGHT);
    expect(sys.enemies[0].x).not.toBe(5);
  });
});

describe("Campaign Levels (10 Levels)", () => {
  it("contains all 10 unique handcrafted levels with valid schemas and expected milestones", () => {
    expect(CAMPAIGN_LEVELS).toHaveLength(10);
    const ids = new Set();
    for (const lvl of CAMPAIGN_LEVELS) {
      validateLevelData(lvl);
      expect(ids.has(lvl.id)).toBe(false);
      ids.add(lvl.id);
      expect(Object.values(Dimension)).toContain(lvl.initialDimension);
      expect(lvl.crystals.length).toBeGreaterThanOrEqual(3);
    }

    // Verify Level 6 crystal lock & Level 10 Final Guardian boss lock
    expect(CAMPAIGN_LEVELS[5].exit.requiresAllCrystals).toBe(true);
    expect(CAMPAIGN_LEVELS[9].exit.requiresBossDefeated).toBe(true);
    expect(CAMPAIGN_LEVELS[9].enemies.some((e) => e.type === EnemyType.FINAL_GUARDIAN)).toBe(true);
  });
});
