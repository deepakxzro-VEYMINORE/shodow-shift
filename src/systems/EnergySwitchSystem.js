import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Energy switches that activate bridges or doors marked with `requiresSwitch: true`
 * and matching `switchId`.
 */
export class EnergySwitchSystem {
  constructor(worldGroup, defs = []) {
    this.worldGroup = worldGroup;
    this.switches = [];

    for (const def of defs) {
      const group = new THREE.Group();
      group.position.set(def.x, def.y, def.z ?? 0);

      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x263147,
        roughness: 0.7,
        metalness: 0.35
      });
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.32, 8), pedMat);
      ped.position.y = 0.16;
      group.add(ped);

      const orbMat = new THREE.MeshStandardMaterial({
        color: GAME_CONFIG.colors.switchIdle,
        emissive: GAME_CONFIG.colors.switchIdle,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.3
      });
      const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), orbMat);
      orb.position.y = 0.85;
      group.add(orb);

      const ringMat = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.colors.switchIdle,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.54, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.34;
      group.add(ring);

      this.worldGroup.add(group);

      this.switches.push({
        id: def.id,
        x: def.x,
        y: def.y,
        z: def.z ?? 0,
        dimension: def.dimension || Dimension.BOTH,
        activated: false,
        group,
        orb,
        orbMat,
        ringMat
      });
    }
  }

  update(elapsed, player, activeDimension, entities, onActivated) {
    for (const sw of this.switches) {
      sw.orb.rotation.y = elapsed * (sw.activated ? 2.6 : 1.0);
      sw.orb.position.y = 0.85 + Math.sin(elapsed * 2.5) * 0.06;

      if (sw.activated) continue;
      if (sw.dimension !== Dimension.BOTH && sw.dimension !== activeDimension) continue;

      const dx = Math.abs(player.x - sw.x);
      const dy = Math.abs(player.y - sw.y);
      const dz = Math.abs(player.z - sw.z);
      // True 3D proximity: balconies at different depths must be reached physically.
      if (dx < 0.95 && dy < 1.25 && dz < 1.75) {
        sw.activated = true;
        sw.orbMat.color.setHex(GAME_CONFIG.colors.switchActive);
        sw.orbMat.emissive.setHex(GAME_CONFIG.colors.switchActive);
        sw.ringMat.color.setHex(GAME_CONFIG.colors.switchActive);

        for (const ent of entities) {
          if (ent.requiresSwitch && (!ent.switchId || ent.switchId === sw.id)) {
            ent.switchActivated = true;
          }
        }
        if (onActivated) onActivated(sw);
      }
    }
  }
}
