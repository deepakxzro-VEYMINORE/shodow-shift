import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

export class CheckpointManager {
  constructor(worldGroup, initialSpawn, initialDimension = Dimension.LIGHT) {
    this.worldGroup = worldGroup;
    this.spawn = { ...initialSpawn, dimension: initialDimension };
    this.checkpoints = [];
  }

  addCheckpoint(def) {
    const group = new THREE.Group();
    group.position.set(def.x, def.y, def.z ?? 0);

    // Ancient stone obelisk base + floating crystal core
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x2a344c,
      roughness: 0.75,
      metalness: 0.3
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.45, 6), baseMat);
    base.position.y = 0.22;
    group.add(base);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.35, 6), baseMat);
    spire.position.y = 1.05;
    group.add(spire);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.5
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
    core.position.y = 2.05;
    group.add(core);

    const beamMat = new THREE.MeshBasicMaterial({
      color: GAME_CONFIG.colors.switchActive,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 3.8, 12, 1, true), beamMat);
    beam.position.y = 1.9;
    group.add(beam);

    this.worldGroup.add(group);

    this.checkpoints.push({
      x: def.x,
      y: def.y,
      z: def.z ?? 0,
      dimension: def.dimension || Dimension.BOTH,
      activated: false,
      group,
      core,
      coreMat,
      beamMat,
      pulse: 0
    });
  }

  update(dt, elapsed, player, activeDimension, onActivate) {
    for (const cp of this.checkpoints) {
      cp.core.rotation.y = elapsed * (cp.activated ? 2.1 : 0.7);
      cp.core.position.y = 2.05 + Math.sin(elapsed * 2.4) * 0.08;

      if (cp.pulse > 0) {
        cp.pulse = Math.max(0, cp.pulse - dt);
        cp.beamMat.opacity = (cp.pulse / 0.9) * 0.45;
      }

      if (cp.activated) continue;
      if (cp.dimension !== Dimension.BOTH && cp.dimension !== activeDimension) continue;

      const dx = Math.abs(player.x - cp.x);
      const dy = Math.abs(player.y - cp.y);
      if (dx < 1.15 && dy < 2.2) {
        cp.activated = true;
        cp.pulse = 0.9;
        cp.coreMat.color.setHex(GAME_CONFIG.colors.switchActive);
        cp.coreMat.emissive.setHex(GAME_CONFIG.colors.switchActive);
        cp.coreMat.emissiveIntensity = 1.3;
        this.spawn = {
          x: cp.x,
          y: cp.y + 0.1,
          z: cp.z,
          dimension: cp.dimension === Dimension.BOTH ? activeDimension : cp.dimension
        };
        if (onActivate) onActivate(cp);
      }
    }
  }

  getRespawnPoint() {
    return this.spawn;
  }
}
