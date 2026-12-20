import * as THREE from "three";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Stylized 3D ancient ruin platform / monolith / phase gate / moving ferry /
 * falling slab / timed phase platform.
 * Uses layered stone slabs, tapered under-bases, glowing rune strips, and non-colour symbols.
 */
export function createPlatformEntity(def, worldGroup) {
  const type = def.type || "platform"; // "platform" | "moving" | "gate" | "bridge" | "falling" | "timed"
  const width = def.width ?? 4;
  const height = def.height ?? (type === "gate" ? 3.2 : 0.72);
  const depth = def.depth ?? 3.6;
  const dimension = def.dimension || Dimension.BOTH;

  const group = new THREE.Group();
  const baseX = def.x;
  const baseY = def.y;
  const baseZ = def.z ?? 0;
  group.position.set(baseX, baseY, baseZ);

  const isLight = dimension === Dimension.LIGHT;
  const isShadow = dimension === Dimension.SHADOW;
  const isBoth = dimension === Dimension.BOTH;

  const mainColor = isLight
    ? GAME_CONFIG.colors.light.main
    : isShadow
      ? GAME_CONFIG.colors.shadow.main
      : GAME_CONFIG.colors.both.stone;

  const bodyColor = isLight
    ? GAME_CONFIG.colors.light.secondary
    : isShadow
      ? GAME_CONFIG.colors.shadow.secondary
      : GAME_CONFIG.colors.both.stoneDark;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.68,
    metalness: 0.28,
    transparent: !isBoth || type === "timed" || type === "falling",
    opacity: 1
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: isBoth ? GAME_CONFIG.colors.both.trim : mainColor,
    emissive: isBoth ? 0x1e2c44 : mainColor,
    emissiveIntensity: isBoth ? 0.22 : 0.65,
    roughness: 0.3,
    metalness: 0.5,
    transparent: true,
    opacity: 1
  });

  let bodyMesh;
  let trimMesh = null;
  const subMeshes = [];

  if (type === "gate") {
    // Tall ancient energy gate with pillars & lintel
    bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, height * 0.92, depth * 0.82), bodyMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    trimMesh = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, height * 0.9, depth * 0.9), trimMat);
    group.add(trimMesh);

    const archMat = new THREE.MeshStandardMaterial({ color: 0x1d263b, roughness: 0.75, metalness: 0.3 });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.55, 0.32, depth + 0.4), archMat);
    lintel.position.y = height / 2 + 0.16;
    group.add(lintel);

    const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, height, 6), archMat);
    pLeft.position.set(0, 0, -depth / 2 - 0.12);
    group.add(pLeft);

    const pRight = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, height, 6), archMat);
    pRight.position.set(0, 0, depth / 2 + 0.12);
    group.add(pRight);
  } else {
    // Main sculpted stone platform + tapered ancient ruin under-keel
    bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.72, depth), bodyMat);
    bodyMesh.position.y = height * 0.14;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    const keel = new THREE.Mesh(
      new THREE.CylinderGeometry(
        Math.min(width, depth) * 0.44,
        Math.min(width, depth) * 0.16,
        height * 0.68,
        6
      ),
      bodyMat
    );
    keel.position.y = -height * 0.38;
    keel.scale.set(width / Math.max(1, Math.min(width, depth)), 1, depth / Math.max(1, Math.min(width, depth)));
    group.add(keel);
    subMeshes.push(keel);

    // Beveled rune top cap
    trimMesh = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.12, depth - 0.1), trimMat);
    trimMesh.position.y = height / 2 - 0.04;
    trimMesh.receiveShadow = true;
    group.add(trimMesh);

    // Side glowing symbols (accessible non-colour distinction)
    if (isLight || isShadow || type === "falling" || type === "timed") {
      const glyphCount = Math.max(1, Math.min(4, Math.floor(width / 2)));
      for (let i = 0; i < glyphCount; i++) {
        const gx = -width / 2 + (i + 0.5) * (width / glyphCount);
        const glyphGeo = isLight
          ? new THREE.OctahedronGeometry(0.14, 0)
          : isShadow
            ? new THREE.TorusGeometry(0.13, 0.036, 6, 12, Math.PI * 1.35)
            : new THREE.TetrahedronGeometry(0.14, 0);
        const glyph = new THREE.Mesh(glyphGeo, trimMat);
        glyph.position.set(gx, 0.06, depth / 2 + 0.05);
        if (isShadow) glyph.rotation.z = Math.PI * 0.3;
        group.add(glyph);
        subMeshes.push(glyph);
      }
    }
  }

  // Ghost wireframe when phased out
  const wireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth));
  const wireMat = new THREE.LineBasicMaterial({
    color: isLight ? GAME_CONFIG.colors.light.main : GAME_CONFIG.colors.shadow.main,
    transparent: true,
    opacity: 0.42
  });
  const wireframe = new THREE.LineSegments(wireGeo, wireMat);
  wireframe.visible = false;
  group.add(wireframe);

  // Red pulse overlay for unsafe-switch or falling-platform warning
  const pulseMat = new THREE.MeshBasicMaterial({
    color: GAME_CONFIG.colors.danger,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const pulseMesh = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, height + 0.08, depth + 0.08), pulseMat);
  group.add(pulseMesh);

  worldGroup.add(group);

  const entity = {
    id: def.id || `plat_${Math.random().toString(36).slice(2, 7)}`,
    type,
    dimension,
    requiresSwitch: Boolean(def.requiresSwitch),
    switchId: def.switchId || null,
    switchActivated: false,
    temporarilyGone: false,
    solid: true,

    x: baseX,
    y: baseY,
    z: baseZ,
    baseX,
    baseY,
    baseZ,
    prevX: baseX,
    prevY: baseY,
    prevZ: baseZ,
    dx: 0,
    dy: 0,
    dz: 0,
    width,
    height,
    depth,

    moveAxis: def.moveAxis || "x",
    moveRange: def.moveRange || 0,
    moveSpeed: def.moveSpeed || 1.2,
    movePhase: def.movePhase || 0,

    // Falling platform state
    _fallState: "ready", // "ready" | "shaking" | "fallen"
    _fallTimer: 0,

    // Timed platform settings
    period: def.period ?? 4.2,
    phase: def.phase ?? 0,
    onRatio: def.onRatio ?? 0.62,

    group,
    bodyMesh,
    trimMesh,
    wireframe,
    pulseMat,
    _pulseTimer: 0,

    triggerRejectPulse() {
      this._pulseTimer = 0.45;
    },

    notifyPlayerStanding() {
      if (this.type === "falling" && this._fallState === "ready") {
        this._fallState = "shaking";
        this._fallTimer = 0.75;
      }
    },

    setActiveState(solid) {
      if ((this.requiresSwitch && !this.switchActivated) || this.temporarilyGone) {
        bodyMesh.visible = false;
        subMeshes.forEach((m) => (m.visible = false));
        if (trimMesh) trimMesh.visible = false;
        wireframe.visible = true;
        wireMat.opacity = 0.2;
        return;
      }

      if (type === "gate") {
        bodyMesh.visible = solid;
        if (trimMesh) trimMesh.visible = solid;
        wireframe.visible = !solid;
        wireMat.opacity = 0.25;
        return;
      }

      if (solid) {
        bodyMesh.visible = true;
        subMeshes.forEach((m) => (m.visible = true));
        bodyMat.opacity = 1;
        trimMat.opacity = 1;
        if (trimMesh) trimMesh.visible = true;
        wireframe.visible = false;
      } else {
        bodyMesh.visible = true;
        subMeshes.forEach((m) => (m.visible = true));
        bodyMat.opacity = 0.12;
        trimMat.opacity = 0.24;
        if (trimMesh) trimMesh.visible = true;
        wireframe.visible = true;
        wireMat.opacity = 0.48;
      }
    },

    update(dt, elapsed, activeDimension) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.prevZ = this.z;

      if (this.type === "moving" && this.moveRange > 0) {
        const offset = Math.sin(elapsed * this.moveSpeed + this.movePhase) * this.moveRange;
        if (this.moveAxis === "y") this.y = this.baseY + offset;
        else if (this.moveAxis === "z") this.z = this.baseZ + offset;
        else this.x = this.baseX + offset;
        group.position.set(this.x, this.y, this.z);
      } else if (this.type === "falling") {
        if (this._fallState === "shaking") {
          this._fallTimer -= dt;
          group.position.x = this.baseX + (Math.random() - 0.5) * 0.12;
          this.pulseMat.opacity = 0.35 + Math.abs(Math.sin(elapsed * 24)) * 0.35;
          if (this._fallTimer <= 0) {
            this._fallState = "fallen";
            this._fallTimer = 2.5;
            this.temporarilyGone = true;
            group.position.x = this.baseX;
            this.pulseMat.opacity = 0;
            this.setActiveState(false);
          }
        } else if (this._fallState === "fallen") {
          this._fallTimer -= dt;
          if (this._fallTimer <= 0) {
            this._fallState = "ready";
            this.temporarilyGone = false;
            const exists = this.dimension === Dimension.BOTH || this.dimension === activeDimension;
            this.setActiveState(exists);
          }
        }
      } else if (this.type === "timed") {
        const cycle = ((elapsed + this.phase) % this.period) / this.period;
        const warnStart = this.onRatio - 0.18;
        if (cycle >= this.onRatio) {
          if (!this.temporarilyGone) {
            this.temporarilyGone = true;
            this.setActiveState(false);
          }
          this.pulseMat.opacity = 0;
        } else {
          if (this.temporarilyGone) {
            this.temporarilyGone = false;
            const exists = this.dimension === Dimension.BOTH || this.dimension === activeDimension;
            this.setActiveState(exists);
          }
          if (cycle >= warnStart) {
            this.pulseMat.opacity = 0.25 + Math.abs(Math.sin(elapsed * 20)) * 0.4;
          } else {
            this.pulseMat.opacity = 0;
          }
        }
      }

      this.dx = this.x - this.prevX;
      this.dy = this.y - this.prevY;
      this.dz = this.z - this.prevZ;

      if (this._pulseTimer > 0) {
        this._pulseTimer = Math.max(0, this._pulseTimer - dt);
        this.pulseMat.opacity = Math.sin((this._pulseTimer / 0.45) * Math.PI) * 0.6;
      } else if (this.type !== "falling" && this.type !== "timed") {
        this.pulseMat.opacity = 0;
      }
    }
  };

  return entity;
}
