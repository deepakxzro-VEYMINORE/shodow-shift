import * as THREE from "three";
import { GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Pooled VFX system for dimension shift shockwave rings, crystal pickup bursts,
 * landing dust, and unsafe-switch pulses. Zero per-frame allocations during bursts.
 */
export class VFXSystem {
  constructor(worldGroup) {
    this.worldGroup = worldGroup;
    this.particles = [];
    this.rings = [];

    const pGeo = new THREE.OctahedronGeometry(0.08, 0);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.colors.light.main,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.worldGroup.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1
      });
    }

    const rGeo = new THREE.RingGeometry(0.4, 0.58, 32);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.colors.light.main,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(rGeo, mat);
      mesh.visible = false;
      this.worldGroup.add(mesh);
      this.rings.push({
        mesh,
        mat,
        life: 0,
        maxLife: 0.4,
        maxScale: 5
      });
    }
  }

  emitBurst(x, y, z, colorHex, count = 14, speed = 3.2) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      const angle = Math.random() * Math.PI * 2;
      const lift = (Math.random() - 0.15) * speed;
      p.vx = Math.cos(angle) * (0.4 + Math.random() * 0.8) * speed;
      p.vy = Math.abs(lift) + 0.6;
      p.vz = (Math.random() - 0.5) * speed * 0.7;
      p.maxLife = 0.35 + Math.random() * 0.25;
      p.life = p.maxLife;
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 1;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  emitRing(x, y, z, colorHex, maxScale = 6.5, duration = 0.42) {
    for (const r of this.rings) {
      if (r.life > 0) continue;
      r.maxLife = duration;
      r.life = duration;
      r.maxScale = maxScale;
      r.mat.color.setHex(colorHex);
      r.mat.opacity = 0.9;
      r.mesh.position.set(x, y, z);
      r.mesh.scale.setScalar(0.5);
      r.mesh.visible = true;
      break;
    }
  }

  update(dt) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 6.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      p.mat.opacity = ratio;
      p.mesh.scale.setScalar(0.4 + ratio * 0.8);
    }

    for (const r of this.rings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.mesh.visible = false;
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const scale = 0.5 + progress * r.maxScale;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = (1 - progress) * 0.85;
    }
  }
}
