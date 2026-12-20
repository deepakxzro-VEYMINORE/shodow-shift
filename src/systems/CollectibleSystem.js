import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Energy crystals + optional hidden exploration relics in full 3D.
 */
export class CollectibleSystem {
  constructor(worldGroup, defs = []) {
    this.worldGroup = worldGroup;
    this.crystals = [];
    this.collectedCount = 0;
    this.relicsCollected = 0;
    this.totalRelics = 0;

    const crystalGeo = new THREE.OctahedronGeometry(0.32, 0);
    const relicGeo = new THREE.DodecahedronGeometry(0.36, 0);
    const ringGeo = new THREE.RingGeometry(0.38, 0.45, 20);

    for (const def of defs) {
      const dim = def.dimension || Dimension.BOTH;
      const isHiddenRelic = Boolean(def.hidden);
      if (isHiddenRelic) this.totalRelics += 1;

      const color = isHiddenRelic
        ? 0xff9f1c
        : dim === Dimension.LIGHT
          ? GAME_CONFIG.colors.light.main
          : dim === Dimension.SHADOW
            ? GAME_CONFIG.colors.shadow.main
            : 0xffe066;

      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: isHiddenRelic ? 1.15 : 0.95,
        roughness: 0.15,
        metalness: 0.35,
        transparent: true,
        opacity: 1
      });

      const group = new THREE.Group();
      group.position.set(def.x, def.y, def.z ?? 0);

      const mesh = new THREE.Mesh(isHiddenRelic ? relicGeo : crystalGeo, mat);
      if (!isHiddenRelic) mesh.scale.set(0.85, 1.38, 0.85);
      group.add(mesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide
      });
      const halo = new THREE.Mesh(ringGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);

      this.worldGroup.add(group);

      this.crystals.push({
        x: def.x,
        y: def.y,
        z: def.z ?? 0,
        dimension: dim,
        hidden: isHiddenRelic,
        collected: false,
        group,
        mesh,
        mat,
        halo,
        haloMat,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  get total() {
    return this.crystals.length;
  }

  update(elapsed, player, activeDimension, onCollect) {
    for (const c of this.crystals) {
      if (c.collected) continue;

      const exists = c.dimension === Dimension.BOTH || c.dimension === activeDimension;
      c.mat.opacity = exists ? 1 : 0.22;
      c.haloMat.opacity = exists ? 0.48 : 0.1;

      c.mesh.rotation.y = elapsed * 2.2 + c.phase;
      c.group.position.y = c.y + Math.sin(elapsed * 2.8 + c.phase) * 0.14;
      c.halo.rotation.z = elapsed * 1.4;

      if (!exists) continue;

      const dx = player.x - c.x;
      const dy = player.y + player.height * 0.5 - c.y;
      const dz = player.z - c.z;
      if (dx * dx + dy * dy + dz * dz < 1.0 * 1.0) {
        c.collected = true;
        c.group.visible = false;
        this.collectedCount += 1;
        if (c.hidden) this.relicsCollected += 1;
        if (onCollect) onCollect(c);
      }
    }
  }
}
