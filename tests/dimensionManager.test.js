import { describe, it, expect, vi } from "vitest";
import { Dimension } from "../src/config/gameConfig.js";
import { DimensionManager } from "../src/world/DimensionManager.js";

function makeBox(overrides = {}) {
  return {
    type: "platform",
    x: 0,
    y: 0,
    z: 0,
    width: 4,
    height: 0.65,
    depth: 3.2,
    dimension: Dimension.BOTH,
    requiresSwitch: false,
    switchActivated: false,
    ...overrides
  };
}

function makePlayer(overrides = {}) {
  return {
    x: 0,
    y: 0.325,
    z: 0,
    width: 0.62,
    height: 1.38,
    depth: 0.62,
    ...overrides
  };
}

describe("DimensionManager", () => {
  it("allows switching when standing on a BOTH platform", () => {
    const plat = makeBox({ dimension: Dimension.BOTH });
    const onChanged = vi.fn();
    const dm = new DimensionManager({
      initial: Dimension.LIGHT,
      entities: [plat],
      onChanged
    });

    const res = dm.toggle(makePlayer());
    expect(res.ok).toBe(true);
    expect(res.current).toBe(Dimension.SHADOW);
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it("rejects switching when standing on a LIGHT-only platform", () => {
    const plat = makeBox({ dimension: Dimension.LIGHT });
    const onRejected = vi.fn();
    const dm = new DimensionManager({
      initial: Dimension.LIGHT,
      entities: [plat],
      onRejected
    });

    const res = dm.toggle(makePlayer());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("UNSAFE_SUPPORT");
    expect(dm.active).toBe(Dimension.LIGHT);
    expect(onRejected).toHaveBeenCalledTimes(1);
  });

  it("rejects switching when an overlapping SHADOW platform occupies player space", () => {
    const floor = makeBox({ dimension: Dimension.BOTH });
    const shadowWall = makeBox({
      type: "gate",
      x: 0,
      y: 1.2,
      width: 1,
      height: 3,
      dimension: Dimension.SHADOW
    });
    const dm = new DimensionManager({
      initial: Dimension.LIGHT,
      entities: [floor, shadowWall]
    });

    const res = dm.toggle(makePlayer());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("BLOCKED_OVERLAP");
  });

  it("handles switch-activated bridges properly", () => {
    const bridge = makeBox({
      type: "bridge",
      dimension: Dimension.BOTH,
      requiresSwitch: true,
      switchActivated: false
    });
    const dm = new DimensionManager({
      initial: Dimension.LIGHT,
      entities: [bridge]
    });

    expect(dm.entityExistsIn(bridge, Dimension.LIGHT)).toBe(false);
    bridge.switchActivated = true;
    expect(dm.entityExistsIn(bridge, Dimension.LIGHT)).toBe(true);
  });
});
