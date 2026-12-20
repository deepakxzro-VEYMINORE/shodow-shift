import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

export const EnemyType = Object.freeze({
  WALKER: "walker",
  WATCHER: "watcher",
  GUARDIAN: "guardian",
  FINAL_GUARDIAN: "final_guardian"
});

export const EnemyAIState = Object.freeze({
  IDLE: "idle",
  PATROL: "patrol",
  DETECT: "detect",
  PURSUIT: "pursuit",
  ATTACK: "attack",
  RECOVERY: "recovery",
  DEFEAT: "defeat"
});

/**
 * Original 3D Enemy & Boss System:
 * - Shadow Walker: patrols a defined platform lane; can be stomped from above.
 * - Shadow Watcher: floating sentinel eye that detects player in range, telegraphs, and lunges.
 * - Guardian: armored void sentinel protecting sanctums; lunges/shockwaves, 2 HP, vulnerable to stomp.
 * - Final Guardian (Shadow Core): multi-stage Level 10 boss (3 HP) with shockwave rings, pursuit,
 *   recovery vulnerability windows, and phase transitions.
 */
export class EnemySystem {
  constructor(worldGroup, defs = []) {
    this.worldGroup = worldGroup;
    this.enemies = defs.map((def) => this._createEnemy(def));
  }

  _createEnemy(def) {
    const type = def.type || EnemyType.WALKER;
    const dim = def.dimension || Dimension.BOTH;
    const group = new THREE.Group();
    group.position.set(def.x, def.y, def.z ?? 0);

    const isBoss = type === EnemyType.FINAL_GUARDIAN;
    const isGuardian = type === EnemyType.GUARDIAN;
    const isWatcher = type === EnemyType.WATCHER;

    const armorMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0x1a0b2e : isGuardian ? 0x201538 : 0x1f1933,
      roughness: 0.45,
      metalness: 0.4
    });

    const eyeColor = isBoss ? 0xff3b6b : isGuardian ? 0xff9f1c : isWatcher ? 0xe056fd : 0xb77bff;
    const glowMat = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: eyeColor,
      emissiveIntensity: 1.25,
      roughness: 0.2
    });

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff4d6d,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });

    let scale = 1.0;
    let height = 1.25;
    let radius = 0.48;
    let maxHp = 1;

    if (isBoss) {
      scale = 1.95;
      height = 2.6;
      radius = 1.05;
      maxHp = 3;

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), armorMat);
      core.position.y = 1.25;
      core.castShadow = true;
      group.add(core);

      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 24), glowMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.25;
      group.add(crown);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), glowMat);
      eye.position.set(0, 1.32, 0.46);
      group.add(eye);
    } else if (isGuardian) {
      scale = 1.35;
      height = 1.75;
      radius = 0.7;
      maxHp = 2;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 1.25, 6), armorMat);
      body.position.y = 0.65;
      body.castShadow = true;
      group.add(body);

      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), armorMat);
      head.position.y = 1.45;
      group.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.2), glowMat);
      visor.position.set(0, 1.46, 0.26);
      group.add(visor);
    } else if (isWatcher) {
      height = 1.1;
      radius = 0.48;
      maxHp = 1;

      const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), armorMat);
      shell.position.y = 0.65;
      shell.castShadow = true;
      group.add(shell);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), glowMat);
      pupil.position.set(0, 0.65, 0.3);
      group.add(pupil);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.035, 6, 18), glowMat);
      halo.position.y = 0.65;
      group.add(halo);
    } else {
      // Shadow Walker
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 6), armorMat);
      body.position.y = 0.55;
      body.castShadow = true;
      group.add(body);

      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.16), glowMat);
      eye.position.set(0, 0.72, 0.24);
      group.add(eye);
    }

    // Telegraph / Shockwave ring on ground
    const shockwave = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.7, 28), ringMat);
    shockwave.rotation.x = -Math.PI / 2;
    shockwave.position.y = 0.08;
    group.add(shockwave);

    this.worldGroup.add(group);

    return {
      id: def.id || `enemy_${Math.random().toString(36).slice(2, 7)}`,
      type,
      dimension: dim,
      isBoss,
      baseX: def.x,
      baseY: def.y,
      baseZ: def.z ?? 0,
      x: def.x,
      y: def.y,
      z: def.z ?? 0,
      patrolRange: def.patrolRange ?? 2.8,
      patrolAxis: def.patrolAxis || "x",
      detectRange: def.detectRange ?? (isBoss ? 9.5 : isGuardian ? 6.5 : isWatcher ? 5.5 : 3.2),
      speed: def.speed ?? (isBoss ? 2.6 : isGuardian ? 2.2 : isWatcher ? 2.4 : 1.7),
      radius,
      height,
      scale,
      hp: maxHp,
      maxHp,
      aiState: EnemyAIState.PATROL,
      stateTimer: 0,
      invulnTimer: 0,
      patrolDir: 1,
      attackTargetX: def.x,
      attackTargetZ: def.z ?? 0,
      shockRadius: 0,
      group,
      glowMat,
      ringMat,
      shockwave,
      defeated: false
    };
  }

  hasBossDefeated() {
    const bosses = this.enemies.filter((e) => e.isBoss);
    if (bosses.length === 0) return true;
    return bosses.every((b) => b.defeated);
  }

  getActiveBoss() {
    return this.enemies.find((e) => e.isBoss && !e.defeated) || null;
  }

  update(dt, elapsed, player, activeDimension, callbacks = {}) {
    for (const e of this.enemies) {
      if (e.defeated) continue;

      const dimVisible = e.dimension === Dimension.BOTH || e.dimension === activeDimension;
      e.group.visible = dimVisible;
      if (!dimVisible) continue;

      if (e.invulnTimer > 0) {
        e.invulnTimer = Math.max(0, e.invulnTimer - dt);
        e.group.visible = Math.floor(elapsed * 20) % 2 === 0;
      }

      e.stateTimer += dt;

      const dx = player.x - e.x;
      const dz = player.z - e.z;
      const distXZ = Math.hypot(dx, dz);
      const dy = Math.abs(player.y - e.y);

      // AI State Machine: idle -> patrol -> detect -> pursuit -> attack -> recovery -> patrol/defeat
      if (e.aiState === EnemyAIState.IDLE) {
        if (e.stateTimer > 0.65) {
          e.aiState = EnemyAIState.PATROL;
          e.stateTimer = 0;
        }
      } else if (e.aiState === EnemyAIState.PATROL) {
        const axisCoord = e.patrolAxis === "z" ? e.z : e.x;
        const baseCoord = e.patrolAxis === "z" ? e.baseZ : e.baseX;
        const nextCoord = axisCoord + e.patrolDir * e.speed * dt;
        if (Math.abs(nextCoord - baseCoord) > e.patrolRange) {
          e.patrolDir *= -1;
          e.aiState = EnemyAIState.IDLE;
          e.stateTimer = 0;
        } else {
          if (e.patrolAxis === "z") e.z = nextCoord;
          else e.x = nextCoord;
        }
        e.group.rotation.y =
          e.patrolAxis === "z"
            ? e.patrolDir > 0 ? 0 : Math.PI
            : e.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;

        if (e.type !== EnemyType.WALKER && distXZ < e.detectRange && dy < 3.5) {
          e.aiState = EnemyAIState.DETECT;
          e.stateTimer = 0;
          if (callbacks.onDetect) callbacks.onDetect(e);
        }
      } else if (e.aiState === EnemyAIState.DETECT) {
        // Brief readable warning telegraph before pursuit/attack
        e.group.rotation.y = Math.atan2(dx, dz);
        e.ringMat.opacity = 0.45 + Math.sin(elapsed * 20) * 0.25;
        e.shockwave.scale.setScalar(1.1);
        if (e.stateTimer > 0.45) {
          e.ringMat.opacity = 0;
          e.aiState = EnemyAIState.PURSUIT;
          e.stateTimer = 0;
        }
      } else if (e.aiState === EnemyAIState.PURSUIT) {
        const len = Math.max(0.01, distXZ);
        const speedMult = e.isBoss && e.hp === 1 ? 1.45 : 1.15;
        const stepX = (dx / len) * e.speed * speedMult * dt;
        const stepZ = (dz / len) * e.speed * speedMult * dt;

        // Clamp pursuit to safe arena bounds around base position
        const maxArena = e.isBoss ? 6.2 : e.patrolRange + 2.2;
        if (Math.abs(e.x + stepX - e.baseX) <= maxArena) e.x += stepX;
        if (Math.abs(e.z + stepZ - e.baseZ) <= maxArena) e.z += stepZ;
        e.group.rotation.y = Math.atan2(dx, dz);

        const attackDist = e.isBoss ? 3.4 : 2.1;
        if (distXZ < attackDist || (e.isBoss && e.stateTimer > 2.2)) {
          e.aiState = EnemyAIState.ATTACK;
          e.stateTimer = 0;
          e.shockRadius = 0.6;
          e.attackTargetX = player.x;
          e.attackTargetZ = player.z;
          if (callbacks.onAttack) callbacks.onAttack(e);
        } else if (distXZ > e.detectRange * 1.45) {
          e.aiState = EnemyAIState.PATROL;
          e.stateTimer = 0;
        }
      } else if (e.aiState === EnemyAIState.ATTACK) {
        if (e.isBoss || e.type === EnemyType.GUARDIAN) {
          // Expanding shockwave pulse
          const maxR = e.isBoss ? 4.4 : 2.6;
          e.shockRadius = Math.min(maxR, e.shockRadius + dt * (e.isBoss ? 5.2 : 4.0));
          e.shockwave.scale.setScalar(e.shockRadius * 1.5);
          e.ringMat.opacity = Math.max(0, 1 - e.shockRadius / maxR) * 0.85;

          if (
            Math.abs(distXZ - e.shockRadius) < 0.65 &&
            player.y < e.y + 0.9 &&
            player.y + player.height > e.y
          ) {
            const kLen = Math.max(0.1, distXZ);
            if (callbacks.onHitPlayer) {
              callbacks.onHitPlayer(e, (dx / kLen) * 6.5, (dz / kLen) * 6.5);
            }
          }

          if (e.stateTimer > 0.85) {
            e.ringMat.opacity = 0;
            e.aiState = EnemyAIState.RECOVERY;
            e.stateTimer = 0;
          }
        } else {
          // Watcher dash lunge
          const ldx = e.attackTargetX - e.x;
          const ldz = e.attackTargetZ - e.z;
          const ldist = Math.hypot(ldx, ldz);
          if (ldist > 0.15) {
            e.x += (ldx / ldist) * e.speed * 2.1 * dt;
            e.z += (ldz / ldist) * e.speed * 2.1 * dt;
          }
          if (e.stateTimer > 0.6) {
            e.aiState = EnemyAIState.RECOVERY;
            e.stateTimer = 0;
          }
        }
      } else if (e.aiState === EnemyAIState.RECOVERY) {
        // Staggered vulnerability cue (glow dims briefly)
        e.glowMat.emissiveIntensity = 0.45 + Math.abs(Math.sin(elapsed * 10)) * 0.4;
        const recoverDur = e.isBoss ? 1.5 : 1.05;
        if (e.stateTimer > recoverDur) {
          e.glowMat.emissiveIntensity = 1.25;
          e.aiState = EnemyAIState.PATROL;
          e.stateTimer = 0;
        }
      }

      // Apply transform & idle float for Watchers/Boss
      const floatY = e.type === EnemyType.WATCHER || e.isBoss ? Math.sin(elapsed * 3.0) * 0.12 : 0;
      e.group.position.set(e.x, e.y + floatY, e.z);

      // Player stomp / body collision check
      if (player.dead) continue;

      const hitDist = e.radius + player.width * 0.42;
      if (distXZ < hitDist && player.y < e.y + e.height && player.y + player.height > e.y) {
        const playerAbove = player.vy < -0.2 && player.y >= e.y + e.height * 0.45;

        if (playerAbove && e.invulnTimer <= 0) {
          e.hp -= 1;
          e.invulnTimer = 0.65;
          player.bounce(10.0);

          if (e.hp <= 0) {
            e.defeated = true;
            e.aiState = EnemyAIState.DEFEAT;
            e.group.visible = false;
            if (callbacks.onDefeat) callbacks.onDefeat(e);
          } else {
            e.aiState = EnemyAIState.RECOVERY;
            e.stateTimer = 0;
            if (callbacks.onEnemyDamaged) callbacks.onEnemyDamaged(e);
          }
        } else if (e.invulnTimer <= 0 && e.aiState !== EnemyAIState.RECOVERY) {
          const kLen = Math.max(0.1, distXZ);
          if (callbacks.onHitPlayer) {
            callbacks.onHitPlayer(e, (dx / kLen) * 6.0, (dz / kLen) * 6.0);
          }
        }
      }
    }
  }
}
