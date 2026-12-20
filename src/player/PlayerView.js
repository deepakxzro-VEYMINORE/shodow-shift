import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";
import { PlayerAnimState } from "./PlayerState.js";

/**
 * Stylized sculpted low-poly Wayfinder Explorer:
 * - Sculpted hooded cloak, tapered armor tunic, shoulder pauldrons, flowing cape
 * - Glowing cyan visor & rune trim; purple energy aura when in Shadow World
 * - Smooth damped animation blending across idle, walk, run, jump, fall, land, shift, victory, defeat
 */
export class PlayerView {
  constructor(scene) {
    this.root = new THREE.Group();
    this.rig = new THREE.Group();
    this.root.add(this.rig);

    // Pivot at chest height so double-jump flips rotate around the body center
    this.spinPivot = new THREE.Group();
    this.spinPivot.position.y = 0.78;
    this.rig.add(this.spinPivot);
    this.body = new THREE.Group();
    this.body.position.y = -0.78;
    this.spinPivot.add(this.body);

    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      roughness: 0.45,
      metalness: 0.35
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x24334d,
      roughness: 0.68,
      metalness: 0.18
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x0e1422,
      roughness: 0.72,
      metalness: 0.25
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: GAME_CONFIG.colors.light.main,
      emissive: GAME_CONFIG.colors.light.main,
      emissiveIntensity: 1.05,
      roughness: 0.2
    });
    this.auraMat = new THREE.MeshBasicMaterial({
      color: GAME_CONFIG.colors.shadow.main,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // Sculpted Torso (tapered cylinder + chest plate + glowing core)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.82;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.56, 8), armorMat);
    chest.castShadow = true;
    this.torso.add(chest);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 12), cloakMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.26;
    this.torso.add(collar);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.trimMat);
    chestCore.position.set(0, 0.06, 0.2);
    this.torso.add(chestCore);

    // Shoulder pauldrons
    const pauldronGeo = new THREE.SphereGeometry(0.11, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const leftPauldron = new THREE.Mesh(pauldronGeo, cloakMat);
    leftPauldron.position.set(-0.26, 0.22, 0);
    leftPauldron.rotation.z = 0.35;
    this.torso.add(leftPauldron);

    const rightPauldron = new THREE.Mesh(pauldronGeo, cloakMat);
    rightPauldron.position.set(0.26, 0.22, 0);
    rightPauldron.rotation.z = -0.35;
    this.torso.add(rightPauldron);

    // Tapered flowing cloak cape
    this.cape = new THREE.Group();
    this.cape.position.set(0, 0.22, -0.16);
    const capeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.34, 0.82, 7, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      cloakMat
    );
    capeMesh.position.y = -0.38;
    capeMesh.rotation.y = Math.PI;
    capeMesh.castShadow = true;
    this.cape.add(capeMesh);

    const capeTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 4, 10, Math.PI * 0.9), this.trimMat);
    capeTrim.rotation.x = Math.PI / 2;
    capeTrim.rotation.z = Math.PI * 0.55;
    capeTrim.position.y = -0.78;
    this.cape.add(capeTrim);
    this.torso.add(this.cape);

    this.body.add(this.torso);

    // Sculpted Hooded Head + Visor
    this.head = new THREE.Group();
    this.head.position.y = 1.28;
    const hoodOuter = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.46, 8), cloakMat);
    hoodOuter.position.set(0, 0.08, -0.02);
    hoodOuter.rotation.x = -0.22;
    hoodOuter.castShadow = true;
    this.head.add(hoodOuter);

    const faceSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x070a12, roughness: 0.25 })
    );
    faceSphere.position.set(0, -0.02, 0.04);
    this.head.add(faceSphere);

    const visor = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.026, 6, 12, Math.PI * 0.72), this.trimMat);
    visor.rotation.x = Math.PI / 2;
    visor.rotation.z = Math.PI * 0.14;
    visor.position.set(0, 0.0, 0.07);
    this.head.add(visor);
    this.body.add(this.head);

    // Articulated Arms (cylinders + glowing gauntlet cuffs)
    const armGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.42, 7);
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.27, 1.0, 0);
    const lArmMesh = new THREE.Mesh(armGeo, armorMat);
    lArmMesh.position.y = -0.18;
    lArmMesh.castShadow = true;
    this.leftArm.add(lArmMesh);
    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 5, 10), this.trimMat);
    lCuff.rotation.x = Math.PI / 2;
    lCuff.position.y = -0.34;
    this.leftArm.add(lCuff);
    this.body.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.27, 1.0, 0);
    const rArmMesh = new THREE.Mesh(armGeo, armorMat);
    rArmMesh.position.y = -0.18;
    rArmMesh.castShadow = true;
    this.rightArm.add(rArmMesh);
    const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 5, 10), this.trimMat);
    rCuff.rotation.x = Math.PI / 2;
    rCuff.position.y = -0.34;
    this.rightArm.add(rCuff);
    this.body.add(this.rightArm);

    // Articulated Legs + Sculpted Boots
    const legGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.36, 7);
    const bootGeo = new THREE.CapsuleGeometry(0.068, 0.09, 4, 8);
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.11, 0.52, 0);
    const lLeg = new THREE.Mesh(legGeo, armorMat);
    lLeg.position.y = -0.16;
    this.leftLeg.add(lLeg);
    const lBoot = new THREE.Mesh(bootGeo, bootMat);
    lBoot.rotation.x = Math.PI / 2;
    lBoot.position.set(0, -0.44, 0.04);
    this.leftLeg.add(lBoot);
    this.body.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.11, 0.52, 0);
    const rLeg = new THREE.Mesh(legGeo, armorMat);
    rLeg.position.y = -0.16;
    this.rightLeg.add(rLeg);
    const rBoot = new THREE.Mesh(bootGeo, bootMat);
    rBoot.rotation.x = Math.PI / 2;
    rBoot.position.set(0, -0.44, 0.04);
    this.rightLeg.add(rBoot);
    this.body.add(this.rightLeg);

    // Shadow World energy aura ring around explorer
    this.shadowAura = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 24), this.auraMat);
    this.shadowAura.rotation.x = Math.PI / 2;
    this.shadowAura.position.y = 0.65;
    this.body.add(this.shadowAura);

    // Grounded drop-shadow disc
    this.shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({
        color: 0x040711,
        transparent: true,
        opacity: 0.5,
        depthWrite: false
      })
    );
    this.shadowBlob.rotation.x = -Math.PI / 2;
    this.shadowBlob.visible = false;

    scene.add(this.root);
    scene.add(this.shadowBlob);

    this._yaw = Math.PI / 2;
    this._isShadow = false;
  }

  setDimension(dimension) {
    this._isShadow = dimension === Dimension.SHADOW;
    const color = this._isShadow ? GAME_CONFIG.colors.shadow.main : GAME_CONFIG.colors.light.main;
    this.trimMat.color.setHex(color);
    this.trimMat.emissive.setHex(color);
  }

  _damp(cur, target, lambda, dt) {
    return THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-lambda * dt));
  }

  update(dt, elapsed, player, animState, shadowHitY) {
    this.root.position.set(player.x, player.y, player.z);

    // Invulnerability blink feedback
    if (player.invulnTimer > 0 && !player.dead) {
      this.rig.visible = Math.floor(elapsed * 18) % 2 === 0;
    } else {
      this.rig.visible = true;
    }

    // Shortest-angle yaw interpolation
    let diff = player.facingYaw - this._yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this._yaw += diff * (1 - Math.exp(-15 * dt));
    this.rig.rotation.y = this._yaw;

    // Double-jump / stomp front flip
    if (player.state && player.state.isSpinning()) {
      this.spinPivot.rotation.x = player.state.getSpinProgress() * Math.PI * 2;
    } else {
      this.spinPivot.rotation.x = 0;
    }

    // Target joint poses for smooth animation blending
    let tTorsoY = 0.82;
    let tTorsoPitch = 0;
    let tHeadY = 1.28;
    let tArmL = 0;
    let tArmR = 0;
    let tLegL = 0;
    let tLegR = 0;
    let tCapeX = 0.14;
    let tScaleX = 1;
    let tScaleY = 1;
    let tRigZ = 0;

    if (animState === PlayerAnimState.IDLE) {
      const bob = Math.sin(elapsed * 2.8) * 0.025;
      tTorsoY += bob;
      tHeadY += bob;
      tArmL = Math.sin(elapsed * 2.0) * 0.06;
      tArmR = -Math.sin(elapsed * 2.0) * 0.06;
      tCapeX = 0.14 + Math.sin(elapsed * 3.4) * 0.06;
    } else if (animState === PlayerAnimState.WALK) {
      const c = elapsed * 9.5;
      const swing = Math.sin(c) * 0.56;
      tTorsoY += Math.abs(Math.sin(c)) * 0.04;
      tHeadY += Math.abs(Math.sin(c)) * 0.04;
      tTorsoPitch = 0.08;
      tLegL = swing;
      tLegR = -swing;
      tArmL = -swing * 0.65;
      tArmR = swing * 0.65;
      tCapeX = 0.34 + Math.sin(c * 1.3) * 0.1;
    } else if (animState === PlayerAnimState.RUN) {
      const c = elapsed * 14.5;
      const swing = Math.sin(c) * 0.88;
      tTorsoY += Math.abs(Math.sin(c)) * 0.07;
      tHeadY += Math.abs(Math.sin(c)) * 0.07;
      tTorsoPitch = 0.2;
      tLegL = swing;
      tLegR = -swing;
      tArmL = -swing * 0.9;
      tArmR = swing * 0.9;
      tCapeX = 0.62 + Math.sin(c * 1.5) * 0.15;
    } else if (animState === PlayerAnimState.JUMP) {
      tScaleX = 0.92;
      tScaleY = 1.1;
      tArmL = -2.1;
      tArmR = -1.9;
      tLegL = 0.42;
      tLegR = -0.35;
      tCapeX = 0.72;
    } else if (animState === PlayerAnimState.FALL) {
      tArmL = -1.15;
      tArmR = -1.35;
      tLegL = -0.25;
      tLegR = 0.28;
      tCapeX = 0.95;
    } else if (animState === PlayerAnimState.LAND) {
      tScaleX = 1.16;
      tScaleY = 0.82;
      tArmL = 0.25;
      tArmR = 0.25;
    } else if (animState === PlayerAnimState.SHIFT) {
      tScaleX = 1.1;
      tScaleY = 0.93;
      tArmL = -1.45;
      tArmR = -1.45;
      tCapeX = 0.85;
    } else if (animState === PlayerAnimState.DEFEAT) {
      tRigZ = 0.55;
      tScaleX = 0.92;
      tScaleY = 0.85;
      tArmL = 0.7;
      tArmR = -0.7;
    } else if (animState === PlayerAnimState.VICTORY) {
      const hop = Math.abs(Math.sin(elapsed * 6.0)) * 0.2;
      tTorsoY += hop;
      tHeadY += hop;
      tArmL = -2.7;
      tArmR = -2.7;
      tCapeX = 0.35;
    }

    const blend = 16;
    this.torso.position.y = this._damp(this.torso.position.y, tTorsoY, blend, dt);
    this.torso.rotation.x = this._damp(this.torso.rotation.x, tTorsoPitch, blend, dt);
    this.head.position.y = this._damp(this.head.position.y, tHeadY, blend, dt);
    this.leftArm.rotation.x = this._damp(this.leftArm.rotation.x, tArmL, blend, dt);
    this.rightArm.rotation.x = this._damp(this.rightArm.rotation.x, tArmR, blend, dt);
    this.leftLeg.rotation.x = this._damp(this.leftLeg.rotation.x, tLegL, blend, dt);
    this.rightLeg.rotation.x = this._damp(this.rightLeg.rotation.x, tLegR, blend, dt);
    this.cape.rotation.x = this._damp(this.cape.rotation.x, tCapeX, blend, dt);
    this.rig.scale.x = this._damp(this.rig.scale.x, tScaleX, 18, dt);
    this.rig.scale.z = this._damp(this.rig.scale.z, tScaleX, 18, dt);
    this.rig.scale.y = this._damp(this.rig.scale.y, tScaleY, 18, dt);
    this.rig.rotation.z = this._damp(this.rig.rotation.z, tRigZ, 12, dt);

    // Shadow world aura pulse
    const targetAura = this._isShadow ? 0.52 + Math.sin(elapsed * 4.5) * 0.16 : 0;
    this.auraMat.opacity = this._damp(this.auraMat.opacity, targetAura, 10, dt);
    this.shadowAura.rotation.z = elapsed * 2.2;
    this.shadowAura.position.y = 0.65 + Math.sin(elapsed * 3.0) * 0.08;

    // Grounded drop shadow
    if (shadowHitY !== null) {
      const dist = Math.max(0, player.y - shadowHitY);
      const scale = Math.max(0.32, 1 - dist * 0.1);
      this.shadowBlob.visible = true;
      this.shadowBlob.position.set(player.x, shadowHitY + 0.02, player.z);
      this.shadowBlob.scale.setScalar(scale);
      this.shadowBlob.material.opacity = Math.max(0.1, 0.52 - dist * 0.055);
    } else {
      this.shadowBlob.visible = false;
    }
  }

  dispose(scene) {
    scene.remove(this.root);
    scene.remove(this.shadowBlob);
    const disposed = new Set();
    for (const obj of [this.root, this.shadowBlob]) {
      obj.traverse((child) => {
        if (child.geometry && !disposed.has(child.geometry)) {
          disposed.add(child.geometry);
          child.geometry.dispose();
        }
        const mats = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
        for (const mat of mats) {
          if (!disposed.has(mat)) {
            disposed.add(mat);
            mat.dispose();
          }
        }
      });
    }
  }
}
