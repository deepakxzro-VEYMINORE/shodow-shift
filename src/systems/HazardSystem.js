import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Full 3D hazards with readable telegraphed warnings:
 * - "pulse": rhythmic floor emitter that flashes amber before erupting
 * - "sweeper": oscillating energy orb moving along X, Y, or Z
 */
export class HazardSystem {
  constructor(worldGroup, defs = []) {
    this.worldGroup = worldGroup;
    this.hazards = [];

    for (const def of defs) {
      const type = def.type || "pulse";
      const dim = def.dimension || Dimension.BOTH;
      const group = new THREE.Group();
      group.position.set(def.x, def.y, def.z ?? 0);

      if (type === "pulse") {
        const width = def.width ?? 2.0;
        const depth = def.depth ?? 2.2;
        const baseMat = new THREE.MeshStandardMaterial({
          color: 0x2c1b2e,
          roughness: 0.7,
          metalness: 0.4
        });
        const pad = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, depth), baseMat);
        pad.position.y = 0.08;
        group.add(pad);

        const warnMat = new THREE.MeshBasicMaterial({
          color: 0xffb703,
          transparent: true,
          opacity: 0.25
        });
        const warnStrip = new THREE.Mesh(
          new THREE.BoxGeometry(width - 0.1, 0.08, depth - 0.15),
          warnMat
        );
        warnStrip.position.y = 0.18;
        group.add(warnStrip);

        const beamMat = new THREE.MeshBasicMaterial({
          color: GAME_CONFIG.colors.danger,
          transparent: true,
          opacity: 0
        });
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.86, 1.7, depth * 0.78),
          beamMat
        );
        beam.position.y = 1.0;
        beam.visible = false;
        group.add(beam);

        this.worldGroup.add(group);
        this.hazards.push({
          type,
          x: def.x,
          y: def.y,
          z: def.z ?? 0,
          width,
          depth,
          height: 1.7,
          dimension: dim,
          period: def.period ?? 3.2,
          phase: def.phase ?? 0,
          activeRatio: def.activeRatio ?? 0.28,
          warnRatio: def.warnRatio ?? 0.28,
          group,
          warnMat,
          beam,
          beamMat,
          isActive: false,
          wasWarned: false
        });
      } else {
        const radius = def.radius ?? 0.48;
        const orbMat = new THREE.MeshStandardMaterial({
          color: GAME_CONFIG.colors.danger,
          emissive: GAME_CONFIG.colors.danger,
          emissiveIntensity: 1.1,
          roughness: 0.2
        });
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), orbMat);
        group.add(orb);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius + 0.16, 0.04, 6, 20),
          new THREE.MeshBasicMaterial({ color: 0xffa6b8 })
        );
        group.add(ring);

        this.worldGroup.add(group);
        this.hazards.push({
          type: "sweeper",
          baseX: def.x,
          baseY: def.y,
          baseZ: def.z ?? 0,
          x: def.x,
          y: def.y,
          z: def.z ?? 0,
          radius,
          axis: def.axis || "y",
          range: def.range ?? 1.8,
          speed: def.speed ?? 1.8,
          phase: def.phase ?? 0,
          dimension: dim,
          group,
          orb,
          ring
        });
      }
    }
  }

  update(elapsed, player, activeDimension, onWarn, onHit) {
    for (const h of this.hazards) {
      const dimMatch = h.dimension === Dimension.BOTH || h.dimension === activeDimension;
      h.group.visible = dimMatch;
      if (!dimMatch) continue;

      if (h.type === "pulse") {
        const cycle = ((elapsed + h.phase) % h.period) / h.period;
        const warnStart = 1 - h.activeRatio - h.warnRatio;
        const activeStart = 1 - h.activeRatio;

        if (cycle >= activeStart) {
          h.isActive = true;
          h.wasWarned = false;
          h.beam.visible = true;
          h.beamMat.opacity = 0.78;
          h.warnMat.color.setHex(GAME_CONFIG.colors.danger);
          h.warnMat.opacity = 0.9;
        } else if (cycle >= warnStart) {
          h.isActive = false;
          h.beam.visible = false;
          const blink = 0.35 + 0.55 * Math.abs(Math.sin(elapsed * 18));
          h.warnMat.color.setHex(0xffb703);
          h.warnMat.opacity = blink;
          if (!h.wasWarned) {
            h.wasWarned = true;
            if (onWarn) onWarn(h);
          }
        } else {
          h.isActive = false;
          h.wasWarned = false;
          h.beam.visible = false;
          h.warnMat.color.setHex(0x64748b);
          h.warnMat.opacity = 0.25;
        }

        if (h.isActive) {
          const hitX = Math.abs(player.x - h.x) < (h.width * 0.42 + player.width * 0.38);
          const hitZ = Math.abs(player.z - h.z) < (h.depth * 0.4 + player.depth * 0.38);
          const hitY = player.y < h.y + h.height && player.y + player.height > h.y + 0.12;
          if (hitX && hitZ && hitY) {
            if (onHit) onHit(h);
            return;
          }
        }
      } else {
        const offset = Math.sin(elapsed * h.speed + h.phase) * h.range;
        h.x = h.axis === "x" ? h.baseX + offset : h.baseX;
        h.y = h.axis === "y" ? h.baseY + offset : h.baseY;
        h.z = h.axis === "z" ? h.baseZ + offset : h.baseZ;
        h.group.position.set(h.x, h.y, h.z);
        h.orb.rotation.x = elapsed * 3.0;
        h.orb.rotation.y = elapsed * 2.4;
        h.ring.rotation.z = -elapsed * 2.5;

        const dx = player.x - h.x;
        const dy = player.y + player.height * 0.5 - h.y;
        const dz = player.z - h.z;
        const hitDist = h.radius + 0.3;
        if (dx * dx + dy * dy + dz * dz < hitDist * hitDist) {
          if (onHit) onHit(h);
          return;
        }
      }
    }
  }
}
