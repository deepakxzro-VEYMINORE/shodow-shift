// INVICTUS — SHADOW SHIFT
// Starter gameplay module: dimension switching + safe platform checks.
// This is an engine-independent JavaScript module. Connect its platform
// objects to your Three.js meshes and your player controller.

export const Dimension = Object.freeze({
  BOTH: "both",
  LIGHT: "light",
  SHADOW: "shadow"
});

export class DimensionManager {
  constructor({ initial = Dimension.LIGHT, platforms = [], onChanged = () => {}, onRejected = () => {} } = {}) {
    this.active = initial;
    this.platforms = platforms;
    this.onChanged = onChanged;
    this.onRejected = onRejected;
  }

  platformExists(platform, dimension) {
    return platform.dimension === Dimension.BOTH || platform.dimension === dimension;
  }

  // Player shape: { x, y, z, width, height, depth }
  // Platform shape: { x, y, z, width, height, depth, dimension }
  findSupport(player, epsilon = 0.12) {
    const feet = player.y;
    return this.platforms.find((p) => {
      const top = p.y + p.height / 2;
      const overlapsX = player.x + player.width / 2 > p.x - p.width / 2 &&
                        player.x - player.width / 2 < p.x + p.width / 2;
      const overlapsZ = player.z + player.depth / 2 > p.z - p.depth / 2 &&
                        player.z - player.depth / 2 < p.z + p.depth / 2;
      return overlapsX && overlapsZ && Math.abs(feet - top) <= epsilon;
    }) || null;
  }

  overlapsSolid(player, dimension) {
    return this.platforms.find((p) => {
      if (!this.platformExists(p, dimension)) return false;
      const px1 = p.x - p.width / 2, px2 = p.x + p.width / 2;
      const py1 = p.y - p.height / 2, py2 = p.y + p.height / 2;
      const pz1 = p.z - p.depth / 2, pz2 = p.z + p.depth / 2;
      return player.x + player.width / 2 > px1 &&
             player.x - player.width / 2 < px2 &&
             player.y + player.height > py1 &&
             player.y < py2 &&
             player.z + player.depth / 2 > pz1 &&
             player.z - player.depth / 2 < pz2;
    }) || null;
  }

  switchTo(next, player) {
    if (next !== Dimension.LIGHT && next !== Dimension.SHADOW) {
      return { ok: false, reason: "INVALID_DIMENSION" };
    }
    if (next === this.active) return { ok: true, changed: false };

    const support = this.findSupport(player);
    if (support && !this.platformExists(support, next)) {
      this.onRejected({ reason: "UNSAFE_SUPPORT", next, platform: support });
      return { ok: false, reason: "UNSAFE_SUPPORT" };
    }

    const obstruction = this.overlapsSolid(player, next);
    if (obstruction) {
      this.onRejected({ reason: "BLOCKED_OVERLAP", next, platform: obstruction });
      return { ok: false, reason: "BLOCKED_OVERLAP" };
    }

    const previous = this.active;
    this.active = next;
    this.onChanged({ previous, current: next });
    return { ok: true, changed: true, previous, current: next };
  }

  toggle(player) {
    const next = this.active === Dimension.LIGHT ? Dimension.SHADOW : Dimension.LIGHT;
    return this.switchTo(next, player);
  }

  applyVisibility() {
    for (const platform of this.platforms) {
      const visible = this.platformExists(platform, this.active);
      if (platform.mesh) platform.mesh.visible = visible;
      if (platform.collider) platform.collider.enabled = visible;
    }
  }
}

// Example platform record:
// {
//   x: 5, y: 0, z: 0,
//   width: 4, height: 0.5, depth: 5,
//   dimension: Dimension.LIGHT,
//   mesh: threeJsMesh,
//   collider: { enabled: true }
// }
