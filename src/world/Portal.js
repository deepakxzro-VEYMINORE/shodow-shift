import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Exit Portal supporting optional Crystal Lock (`requiresAllCrystals`) and Boss Lock (`requiresBossDefeated`).
 */
export class Portal {
  constructor(worldGroup, def) {
    this.x = def.x;
    this.y = def.y;
    this.z = def.z ?? 0;
    this.dimension = def.dimension || Dimension.BOTH;
    this.requiresAllCrystals = Boolean(def.requiresAllCrystals);
    this.requiresBossDefeated = Boolean(def.requiresBossDefeated);
    this.unlocked = !this.requiresAllCrystals && !this.requiresBossDefeated;
    this.triggered = false;

    this.group = new THREE.Group();
    this.group.position.set(this.x, this.y, this.z);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x26324d,
      roughness: 0.55,
      metalness: 0.4
    });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.18, 12, 32), frameMat);
    ring.position.y = 1.4;
    ring.castShadow = true;
    this.group.add(ring);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.28, 8), frameMat);
    plinth.position.y = 0.14;
    this.group.add(plinth);

    this.innerMat = new THREE.MeshBasicMaterial({
      color: this.unlocked ? GAME_CONFIG.colors.portal : GAME_CONFIG.colors.portalLocked,
      transparent: true,
      opacity: this.unlocked ? 0.78 : 0.25,
      side: THREE.DoubleSide
    });
    this.innerDisc = new THREE.Mesh(new THREE.CircleGeometry(1.04, 28), this.innerMat);
    this.innerDisc.position.y = 1.4;
    this.group.add(this.innerDisc);

    this.lightRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.048, 8, 28),
      new THREE.MeshBasicMaterial({ color: GAME_CONFIG.colors.light.main })
    );
    this.lightRing.position.y = 1.4;
    this.group.add(this.lightRing);

    this.shadowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.048, 8, 28),
      new THREE.MeshBasicMaterial({ color: GAME_CONFIG.colors.shadow.main })
    );
    this.shadowRing.position.y = 1.4;
    this.group.add(this.shadowRing);

    worldGroup.add(this.group);
  }

  setUnlocked(isUnlocked, onUnlock = null) {
    if (this.unlocked === isUnlocked) return;
    this.unlocked = isUnlocked;
    this.innerMat.color.setHex(
      isUnlocked ? GAME_CONFIG.colors.portal : GAME_CONFIG.colors.portalLocked
    );
    this.innerMat.opacity = isUnlocked ? 0.78 : 0.25;
    if (isUnlocked && onUnlock) onUnlock();
  }

  update(elapsed, player, activeDimension) {
    const spinRate = this.unlocked ? 1.5 : 0.35;
    this.lightRing.rotation.z = elapsed * spinRate;
    this.lightRing.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
    this.shadowRing.rotation.z = -elapsed * spinRate * 1.2;
    this.shadowRing.rotation.x = Math.cos(elapsed * 1.1) * 0.35;

    const pulse = this.unlocked ? 0.94 + Math.sin(elapsed * 3.6) * 0.06 : 0.75;
    this.innerDisc.scale.set(pulse, pulse, 1);

    const activeHere = this.dimension === Dimension.BOTH || this.dimension === activeDimension;
    this.innerDisc.visible = activeHere;

    if (this.triggered || !activeHere || !this.unlocked) return false;

    const dx = player.x - this.x;
    const dz = player.z - this.z;
    const dy = player.y + player.height * 0.5 - (this.y + 1.3);
    if (dx * dx + dz * dz < 1.15 * 1.15 && Math.abs(dy) < 1.5) {
      this.triggered = true;
      return true;
    }
    return false;
  }
}
