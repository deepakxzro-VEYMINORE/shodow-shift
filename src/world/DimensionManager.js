import { Dimension } from "../config/gameConfig.js";

/**
 * Authoritative DimensionManager supporting:
 * - Static, moving, falling, and timed platforms
 * - Phase gates (tall energy barriers)
 * - Switch-activated bridges
 * - Safe-switch validation (rejects unsafe support removal or solid overlap)
 */
export class DimensionManager {
  constructor({
    initial = Dimension.LIGHT,
    entities = [],
    onChanged = () => {},
    onRejected = () => {}
  } = {}) {
    this.active = initial;
    this.entities = entities;
    this.onChanged = onChanged;
    this.onRejected = onRejected;
  }

  setEntities(entities) {
    this.entities = entities;
    this.applyState();
  }

  entityExistsIn(entity, dimension) {
    if (entity.requiresSwitch && !entity.switchActivated) {
      return false;
    }
    if (entity.temporarilyGone) {
      return false;
    }
    if (entity.type === "gate") {
      return entity.dimension === dimension;
    }
    return entity.dimension === Dimension.BOTH || entity.dimension === dimension;
  }

  getActiveSolids(dimension = this.active) {
    return this.entities.filter((e) => this.entityExistsIn(e, dimension));
  }

  findSupport(player, epsilon = 0.16) {
    const feet = player.y;
    return (
      this.entities.find((p) => {
        if (!this.entityExistsIn(p, this.active)) return false;
        const top = p.y + p.height / 2;
        const overlapsX =
          player.x + player.width / 2 > p.x - p.width / 2 + 0.02 &&
          player.x - player.width / 2 < p.x + p.width / 2 - 0.02;
        const overlapsZ =
          player.z + player.depth / 2 > p.z - p.depth / 2 + 0.02 &&
          player.z - player.depth / 2 < p.z + p.depth / 2 - 0.02;
        return overlapsX && overlapsZ && Math.abs(feet - top) <= epsilon;
      }) || null
    );
  }

  overlapsSolid(player, dimension) {
    return (
      this.entities.find((p) => {
        if (!this.entityExistsIn(p, dimension)) return false;
        const px1 = p.x - p.width / 2;
        const px2 = p.x + p.width / 2;
        const py1 = p.y - p.height / 2;
        const py2 = p.y + p.height / 2;
        const pz1 = p.z - p.depth / 2;
        const pz2 = p.z + p.depth / 2;

        return (
          player.x + player.width / 2 > px1 + 0.03 &&
          player.x - player.width / 2 < px2 - 0.03 &&
          player.y + player.height > py1 + 0.03 &&
          player.y < py2 - 0.03 &&
          player.z + player.depth / 2 > pz1 + 0.03 &&
          player.z - player.depth / 2 < pz2 - 0.03
        );
      }) || null
    );
  }

  switchTo(next, player) {
    if (next !== Dimension.LIGHT && next !== Dimension.SHADOW) {
      return { ok: false, reason: "INVALID_DIMENSION" };
    }
    if (next === this.active) {
      return { ok: true, changed: false };
    }

    const support = this.findSupport(player);
    if (support && !this.entityExistsIn(support, next)) {
      this.onRejected({ reason: "UNSAFE_SUPPORT", next, entity: support });
      return { ok: false, reason: "UNSAFE_SUPPORT", entity: support };
    }

    const obstruction = this.overlapsSolid(player, next);
    if (obstruction) {
      this.onRejected({ reason: "BLOCKED_OVERLAP", next, entity: obstruction });
      return { ok: false, reason: "BLOCKED_OVERLAP", entity: obstruction };
    }

    const previous = this.active;
    this.active = next;
    this.applyState();
    this.onChanged({ previous, current: next });
    return { ok: true, changed: true, previous, current: next };
  }

  toggle(player) {
    const next = this.active === Dimension.LIGHT ? Dimension.SHADOW : Dimension.LIGHT;
    return this.switchTo(next, player);
  }

  reset(initial = Dimension.LIGHT) {
    this.active = initial;
    this.applyState();
  }

  applyState() {
    for (const entity of this.entities) {
      const solid = this.entityExistsIn(entity, this.active);
      entity.solid = solid;
      if (entity.setActiveState) {
        entity.setActiveState(solid, this.active);
      }
    }
  }
}
