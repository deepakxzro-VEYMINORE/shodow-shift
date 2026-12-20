import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { computeGrade, bestGrade, GRADE } from "../src/core/Scoring.js";
import { formatTime, formatGradeLabel } from "../src/utils/format.js";
import { SaveManager, STORAGE_KEY, createDefaultSave } from "../src/core/SaveManager.js";
import { EnergySwitchSystem } from "../src/systems/EnergySwitchSystem.js";
import { CAMPAIGN_LEVELS } from "../src/levels/campaign.js";
import { Dimension } from "../src/config/gameConfig.js";
import { detectDeviceProfile } from "../src/utils/device.js";
import { PlayerController } from "../src/player/PlayerController.js";

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries())
  };
}

const testProfile = { quality: "medium", reducedMotion: false };

describe("Scoring", () => {
  it("awards Gold only for all crystals within par time", () => {
    expect(computeGrade({ crystals: 3, totalCrystals: 3, timeSeconds: 40, parTime: 60 })).toBe(GRADE.GOLD);
    expect(computeGrade({ crystals: 3, totalCrystals: 3, timeSeconds: 60, parTime: 60 })).toBe(GRADE.GOLD);
    expect(computeGrade({ crystals: 3, totalCrystals: 3, timeSeconds: 60.01, parTime: 60 })).toBe(GRADE.SILVER);
    expect(computeGrade({ crystals: 2, totalCrystals: 3, timeSeconds: 30, parTime: 60 })).toBe(GRADE.SILVER);
    expect(computeGrade({ crystals: 1, totalCrystals: 3, timeSeconds: 30, parTime: 60 })).toBe(GRADE.BRONZE);
  });

  it("treats a crystal-free level as Silver when cleared", () => {
    expect(computeGrade({ crystals: 0, totalCrystals: 0, timeSeconds: 10, parTime: 30 })).toBe(GRADE.GOLD);
    expect(computeGrade({ crystals: 0, totalCrystals: 0, timeSeconds: 45, parTime: 30 })).toBe(GRADE.SILVER);
  });

  it("compares grades by rank", () => {
    expect(bestGrade(GRADE.SILVER, GRADE.GOLD)).toBe(GRADE.GOLD);
    expect(bestGrade(GRADE.GOLD, GRADE.BRONZE)).toBe(GRADE.GOLD);
    expect(bestGrade(null, GRADE.SILVER)).toBe(GRADE.SILVER);
  });
});

describe("formatTime", () => {
  it("formats whole seconds as MM:SS", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(34.99)).toBe("00:34");
    expect(formatTime(90)).toBe("01:30");
    expect(formatTime(3599.9)).toBe("59:59");
  });

  it("supports centisecond precision when requested", () => {
    expect(formatTime(34.567, { showMillis: true })).toBe("00:34.56");
    expect(formatTime(90, { showMillis: true })).toBe("01:30.00");
  });

  it("clamps invalid and negative values to zero", () => {
    expect(formatTime(-5)).toBe("00:00");
    expect(formatTime(NaN)).toBe("00:00");
    expect(formatTime(undefined, { showMillis: true })).toBe("00:00.00");
    expect(formatGradeLabel("gold")).toBe("GOLD");
    expect(formatGradeLabel(null)).toBe("—");
  });
});

describe("SaveManager", () => {
  it("creates defaults from the injected device profile", () => {
    const storage = createMemoryStorage();
    const save = new SaveManager({
      storage,
      totalLevels: 10,
      profile: { quality: "low", reducedMotion: true }
    });
    expect(save.data.settings.quality).toBe("low");
    expect(save.data.settings.reducedMotion).toBe(true);
    expect(save.data.unlockedLevel).toBe(1);
    expect(save.data.completedLevels).toEqual([]);
  });

  it("recovers from corrupt JSON and sanitizes hostile values", () => {
    const corrupt = createMemoryStorage({ [STORAGE_KEY]: "{not valid json" });
    const a = new SaveManager({ storage: corrupt, totalLevels: 10, profile: testProfile });
    expect(a.data.unlockedLevel).toBe(1);

    const hostile = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 999,
        unlockedLevel: 5000,
        completedLevels: [1, 1, "2", 0, 999, "x"],
        bestScores: {
          1: { grade: "platinum", crystals: -4, totalCrystals: 3, timeSeconds: "fast" },
          2: { grade: "gold", crystals: 2.8, totalCrystals: 3, timeSeconds: 42.129 },
          999: { grade: "gold", crystals: 3, totalCrystals: 3, timeSeconds: 10 }
        },
        settings: {
          music: 9,
          sfx: -3,
          quality: "ultra",
          cameraDistance: 999,
          cameraSensitivity: "abc",
          muted: "true",
          leftHanded: 7
        }
      })
    });
    const b = new SaveManager({ storage: hostile, totalLevels: 10, profile: testProfile });
    expect(b.data.version).toBe(3);
    expect(b.data.unlockedLevel).toBe(10);
    expect(b.data.completedLevels).toEqual([1, 2]);
    expect(b.data.bestScores[999]).toBeUndefined();
    expect(b.data.bestScores[1]).toEqual({ grade: "bronze", crystals: 0, totalCrystals: 3, timeSeconds: 0 });
    expect(b.data.bestScores[2]).toEqual({ grade: "gold", crystals: 2, totalCrystals: 3, timeSeconds: 42.13 });
    expect(b.data.settings.music).toBe(1);
    expect(b.data.settings.sfx).toBe(0);
    expect(b.data.settings.quality).toBe("medium");
    expect(b.data.settings.cameraDistance).toBe(14.5);
    expect(b.data.settings.cameraSensitivity).toBe(1.0);
    expect(b.data.settings.muted).toBe(true);
    expect(b.data.settings.leftHanded).toBe(false);
  });

  it("keeps independent bests and unlocks the next sanctum", () => {
    const storage = createMemoryStorage();
    const save = new SaveManager({ storage, totalLevels: 10, profile: testProfile });

    const first = save.recordLevelComplete(1, {
      grade: GRADE.SILVER,
      crystals: 2,
      totalCrystals: 3,
      timeSeconds: 50.5
    });
    expect(first.isFirstClear).toBe(true);
    expect(first.isNewBestGrade).toBe(true);
    expect(save.data.unlockedLevel).toBe(2);

    // Faster time but fewer crystals: grade + crystal count bests are preserved, time improves.
    const second = save.recordLevelComplete(1, {
      grade: GRADE.BRONZE,
      crystals: 1,
      totalCrystals: 3,
      timeSeconds: 40.25
    });
    expect(second.isFirstClear).toBe(false);
    expect(second.isNewBestTime).toBe(true);
    expect(second.isNewBestGrade).toBe(false);
    expect(second.record).toEqual({
      grade: GRADE.SILVER,
      crystals: 2,
      totalCrystals: 3,
      timeSeconds: 40.25
    });
    expect(save.getBestTime(1)).toBe(40.25);

    // Slower time does not replace best time.
    const third = save.recordLevelComplete(1, {
      grade: GRADE.GOLD,
      crystals: 3,
      totalCrystals: 3,
      timeSeconds: 55
    });
    expect(third.isNewBestTime).toBe(false);
    expect(third.isNewBestGrade).toBe(true);
    expect(third.record.timeSeconds).toBe(40.25);
    expect(third.record.grade).toBe(GRADE.GOLD);
    expect(save.getTotalGoldMedals()).toBe(1);
    expect(save.getTotalCrystalsCollected()).toBe(3);

    // Reload round-trip through injected storage.
    const reloaded = new SaveManager({ storage, totalLevels: 10, profile: testProfile });
    expect(reloaded.getLevelRecord(1)).toEqual(third.record);
    expect(reloaded.data.unlockedLevel).toBe(2);
  });

  it("caps unlock at the final level and preserves settings on reset", () => {
    const storage = createMemoryStorage();
    const save = new SaveManager({ storage, totalLevels: 10, profile: testProfile });
    save.recordLevelComplete(10, { grade: GRADE.GOLD, crystals: 3, totalCrystals: 3, timeSeconds: 20 });
    expect(save.data.unlockedLevel).toBe(10);

    save.updateSettings({ quality: "high", leftHanded: true, music: 0.25 });
    save.resetProgress();
    expect(save.data.completedLevels).toEqual([]);
    expect(save.data.settings.quality).toBe("high");
    expect(save.data.settings.leftHanded).toBe(true);
    expect(save.data.settings.music).toBe(0.25);
  });

  it("returns a safe default save when storage is unavailable", () => {
    const save = new SaveManager({ storage: null, totalLevels: 10, profile: testProfile });
    expect(save.save()).toBe(false);
    expect(save.data).toEqual(createDefaultSave(testProfile));
  });
});

describe("EnergySwitchSystem proximity (3D)", () => {
  it("does not trigger a balcony switch from the main platform below it", () => {
    const group = new THREE.Group();
    const bridge = { requiresSwitch: true, switchId: "sw_9a", switchActivated: false };
    const sys = new EnergySwitchSystem(group, [
      { id: "sw_9a", x: 22.8, y: 2.56, z: -3.2, dimension: Dimension.LIGHT }
    ]);

    // Player standing on the main platform (top y=1.16) directly under/near the balcony.
    sys.update(0, { x: 22.8, y: 1.16, z: -2.7 }, Dimension.LIGHT, [bridge]);
    expect(bridge.switchActivated).toBe(false);

    // Player on the balcony itself (top y=2.56, z=-3.2).
    sys.update(0.1, { x: 22.8, y: 2.56, z: -3.2 }, Dimension.LIGHT, [bridge]);
    expect(bridge.switchActivated).toBe(true);
  });

  it("requires the matching active dimension", () => {
    const group = new THREE.Group();
    const bridge = { requiresSwitch: true, switchId: "sw_b", switchActivated: false };
    const sys = new EnergySwitchSystem(group, [
      { id: "sw_b", x: 0, y: 1, z: 0, dimension: Dimension.SHADOW }
    ]);

    sys.update(0, { x: 0, y: 1, z: 0 }, Dimension.LIGHT, [bridge]);
    expect(bridge.switchActivated).toBe(false);
    sys.update(0.1, { x: 0, y: 1, z: 0 }, Dimension.SHADOW, [bridge]);
    expect(bridge.switchActivated).toBe(true);
  });
});

describe("Campaign switch placement sanity", () => {
  it("places every energy switch on a platform reachable in its dimension", () => {
    for (const level of CAMPAIGN_LEVELS) {
      for (const sw of level.switches || []) {
        const supported = (level.platforms || []).some((pl) => {
          const dimOk = pl.dimension === Dimension.BOTH || pl.dimension === sw.dimension;
          if (!dimOk) return false;
          const halfW = (pl.width ?? 3) / 2;
          const halfD = (pl.depth ?? 3) / 2;
          const top = pl.y + (pl.height ?? 0.72) / 2;
          return (
            Math.abs(sw.x - pl.x) <= halfW &&
            Math.abs((sw.z ?? 0) - (pl.z ?? 0)) <= halfD &&
            Math.abs(sw.y - top) <= 0.5
          );
        });
        expect(supported, `Level ${level.id} switch ${sw.id} must sit on a platform`).toBe(true);
      }
    }
  });
});

describe("Device profile detection", () => {
  it("selects sensible defaults across device classes", () => {
    const lowEndPhone = detectDeviceProfile({
      navigator: { maxTouchPoints: 5, hardwareConcurrency: 4, deviceMemory: 3 },
      devicePixelRatio: 2,
      matchMedia: (q) => ({ matches: q.includes("coarse") })
    });
    expect(lowEndPhone.quality).toBe("low");
    expect(lowEndPhone.isTouch).toBe(true);

    const highEndDesktop = detectDeviceProfile({
      navigator: { maxTouchPoints: 0, hardwareConcurrency: 16, deviceMemory: 16 },
      devicePixelRatio: 2,
      matchMedia: () => ({ matches: false })
    });
    expect(highEndDesktop.quality).toBe("high");
    expect(highEndDesktop.isTouch).toBe(false);

    const saveDataPhone = detectDeviceProfile({
      navigator: { maxTouchPoints: 5, hardwareConcurrency: 8, deviceMemory: 8, connection: { saveData: true } },
      devicePixelRatio: 3,
      matchMedia: (q) => ({ matches: q.includes("coarse") })
    });
    expect(saveDataPhone.quality).toBe("low");
  });
});

describe("PlayerState double-jump spin", () => {
  it("tracks spin progress and clears on reset", () => {
    const player = new PlayerController();
    player.spawnAt({ x: 0, y: 1, z: 0 }, true);
    expect(player.state.isSpinning()).toBe(false);
    player.state.triggerDoubleJump();
    expect(player.state.isSpinning()).toBe(true);
    player.state.update(0.23, { grounded: false, speedXZ: 0, vy: 0, isRunning: false });
    expect(player.state.getSpinProgress()).toBeCloseTo(0.5, 2);
    player.state.update(1, { grounded: false, speedXZ: 0, vy: 0, isRunning: false });
    expect(player.state.isSpinning()).toBe(false);
    player.state.triggerDoubleJump();
    player.state.reset();
    expect(player.state.isSpinning()).toBe(false);
  });
});
