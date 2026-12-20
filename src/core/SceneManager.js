import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";
import { CameraController } from "../camera/CameraController.js";

export class SceneManager {
  constructor(container, settings = {}) {
    this.container = container;
    this.quality = settings.quality || "medium";
    this.preset = GAME_CONFIG.qualityPresets[this.quality] || GAME_CONFIG.qualityPresets.medium;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(GAME_CONFIG.colors.light.fog, 0.015);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(GAME_CONFIG.camera.fov, width / height, 0.1, 160);
    this.cameraController = new CameraController(this.camera, {
      distance: settings.cameraDistance ?? GAME_CONFIG.camera.defaultDistance,
      sensitivity: settings.cameraSensitivity ?? 1.0
    });

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.preset.antialias,
      powerPreference: "high-performance",
      alpha: false
    });
    this._currentDpr = Math.min(window.devicePixelRatio || 1, this.preset.maxDpr);
    this.renderer.setPixelRatio(this._currentDpr);
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = this.preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    this._tmpColor = new THREE.Color();
    this._palette = this._buildPalette();

    this._setupLights();
    this._setupBackdrop();
    this._setupPostProcessing(width, height);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this._targetDim = Dimension.LIGHT;
    this._dimBlend = 0;

    // Adaptive resolution state
    this._perfElapsed = 0;
    this._perfFrames = 0;
    this._perfCooldown = 2;

    this._onResize = this._onResize.bind(this);
    this._onContextLost = this._onContextLost.bind(this);
    this._onContextRestored = this._onContextRestored.bind(this);
    window.addEventListener("resize", this._onResize);
    this.renderer.domElement.addEventListener("webglcontextlost", this._onContextLost, false);
    this.renderer.domElement.addEventListener("webglcontextrestored", this._onContextRestored, false);
  }

  _buildPalette() {
    const L = GAME_CONFIG.colors.light;
    const S = GAME_CONFIG.colors.shadow;
    const c = (hex) => new THREE.Color(hex);
    return {
      light: {
        fog: c(L.fog),
        ambient: c(L.ambient),
        key: c(L.keyLight),
        rim: c(L.rimLight),
        main: c(L.main),
        ruinEmissive: c(0x0f273c),
        skyTop: c(L.skyTop),
        skyBottom: c(L.skyBottom)
      },
      shadow: {
        fog: c(S.fog),
        ambient: c(S.ambient),
        key: c(S.keyLight),
        rim: c(S.rimLight),
        main: c(S.main),
        ruinEmissive: c(0x281242),
        skyTop: c(S.skyTop),
        skyBottom: c(S.skyBottom)
      }
    };
  }

  _setupPostProcessing(width, height) {
    const bloomCfg = this.preset.bloom;
    this.usePost = Boolean(bloomCfg && bloomCfg.enabled);
    this.composer = null;
    this.bloomPass = null;

    if (!this.usePost) return;

    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._currentDpr);
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloomCfg.strength,
      bloomCfg.radius,
      bloomCfg.threshold
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  _applyPostPreset() {
    const bloomCfg = this.preset.bloom;
    const shouldUsePost = Boolean(bloomCfg && bloomCfg.enabled);
    if (shouldUsePost && !this.composer) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this._setupPostProcessing(width, height);
      return;
    }
    this.usePost = shouldUsePost;
    if (this.bloomPass && bloomCfg) {
      this.bloomPass.strength = bloomCfg.strength;
      this.bloomPass.radius = bloomCfg.radius;
      this.bloomPass.threshold = bloomCfg.threshold;
      this.bloomPass.enabled = shouldUsePost;
    }
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(
      GAME_CONFIG.colors.light.ambient,
      0x0e1424,
      1.0
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(GAME_CONFIG.colors.light.keyLight, 1.5);
    this.keyLight.position.set(10, 20, 12);
    this.keyLight.castShadow = this.preset.shadows;
    const shadowSize = this.preset.shadowMapSize || 1024;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 70;
    const d = 20;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.001;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(GAME_CONFIG.colors.light.rimLight, 0.8);
    this.rimLight.position.set(-14, 10, -12);
    this.scene.add(this.rimLight);
  }

  _setupBackdrop() {
    const skyGeo = new THREE.SphereGeometry(105, 24, 16);
    const pos = skyGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    this._skyT = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      this._skyT[i] = THREE.MathUtils.clamp((y + 30) / 95, 0, 1);
    }
    skyGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // Subtle starfield revealed in the Shadow dimension
    const starCount = 280;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      const radius = 92;
      starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      starPos[i * 3 + 1] = Math.cos(phi) * radius * 0.72 + 8;
      starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xd9d2ff,
      size: 0.55,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.starField = new THREE.Points(starGeo, this.starMat);
    this.starField.renderOrder = -9;
    this.scene.add(this.starField);

    this.ruinsGroup = new THREE.Group();
    this.scene.add(this.ruinsGroup);
    this._buildBackgroundRuins();
    this._buildAmbientParticles();
    this._applyDimensionPalette(0);
  }

  _buildBackgroundRuins() {
    while (this.ruinsGroup.children.length > 0) {
      const obj = this.ruinsGroup.children.pop();
      obj.traverse((c) => {
        c.geometry?.dispose();
      });
    }
    this.ruinMat?.dispose();
    this.ruinGlowMat?.dispose();

    const count = this.preset.bgRuins;
    this.ruinMat = new THREE.MeshStandardMaterial({
      color: 0x162238,
      roughness: 0.85,
      metalness: 0.2,
      emissive: 0x0f273c,
      emissiveIntensity: 0.5
    });
    this.ruinGlowMat = new THREE.MeshBasicMaterial({
      color: GAME_CONFIG.colors.light.main,
      transparent: true,
      opacity: 0.45
    });

    this.bgRuins = [];
    const spireGeo = new THREE.CylinderGeometry(0.6, 1.35, 1, 6);
    const islandGeo = new THREE.ConeGeometry(1.7, 1.6, 6);
    const runeRingGeo = new THREE.TorusGeometry(1.2, 0.04, 5, 16);

    for (let i = 0; i < count; i++) {
      const cluster = new THREE.Group();
      const x = -22 + i * (135 / Math.max(count, 1)) + ((i % 3) - 1) * 3.0;
      const y = -8 + ((i * 7) % 16) - 3;
      const z = -15 - (i % 6) * 6.5;

      const h = 5 + (i % 5) * 2.5;
      const spire = new THREE.Mesh(spireGeo, this.ruinMat);
      spire.scale.set(1 + (i % 3) * 0.45, h, 1 + (i % 3) * 0.45);
      cluster.add(spire);

      const cap = new THREE.Mesh(islandGeo, this.ruinMat);
      cap.rotation.x = Math.PI;
      cap.position.y = -h * 0.5 - 0.6;
      cap.scale.set(1 + (i % 3) * 0.4, 1.1, 1 + (i % 3) * 0.4);
      cluster.add(cap);

      if (i % 2 === 0) {
        const ring = new THREE.Mesh(runeRingGeo, this.ruinGlowMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h * 0.35;
        ring.scale.setScalar(1 + (i % 3) * 0.35);
        cluster.add(ring);
      }

      cluster.position.set(x, y, z);
      cluster.rotation.y = (i * 0.7) % Math.PI;
      this.ruinsGroup.add(cluster);
      this.bgRuins.push({
        mesh: cluster,
        baseY: y,
        speed: 0.3 + (i % 4) * 0.14,
        phase: i * 1.15
      });
    }
  }

  _buildAmbientParticles() {
    if (this.motes) {
      this.scene.remove(this.motes);
      this.motes.geometry.dispose();
      this.motes.material.dispose();
      this.motes = null;
    }
    const count = Math.floor(170 * this.preset.particleScale);
    if (count <= 0) return;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.15) * 90;
      positions[i * 3 + 1] = Math.random() * 20 - 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 26 - 2;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.motesMat = new THREE.PointsMaterial({
      color: GAME_CONFIG.colors.light.main,
      size: 0.16,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.motes = new THREE.Points(geo, this.motesMat);
    this.scene.add(this.motes);
  }

  _setPixelRatio(dpr) {
    const maxDpr = Math.min(window.devicePixelRatio || 1, this.preset.maxDpr);
    const ratio = THREE.MathUtils.clamp(dpr, 0.55, maxDpr);
    if (Math.abs(ratio - this._currentDpr) < 0.01) return;
    this._currentDpr = ratio;
    this.renderer.setPixelRatio(ratio);
    if (this.composer) {
      this.composer.setPixelRatio(ratio);
    }
  }

  _applyShadowPreset() {
    const size = this.preset.shadowMapSize || 1024;
    if (this.keyLight.shadow.mapSize.x !== size) {
      this.keyLight.shadow.mapSize.set(size, size);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }
  }

  applySettings(settings) {
    if (settings.quality && settings.quality !== this.quality) {
      this.quality = settings.quality;
      this.preset = GAME_CONFIG.qualityPresets[this.quality] || GAME_CONFIG.qualityPresets.medium;
      this.renderer.shadowMap.enabled = this.preset.shadows;
      this.keyLight.castShadow = this.preset.shadows;
      this._applyShadowPreset();
      this._applyPostPreset();
      this._setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.maxDpr));
      this._applyDimensionPalette(this._dimBlend);
      this._buildBackgroundRuins();
      this._buildAmbientParticles();
      this._applyDimensionPalette(this._dimBlend);
      this._perfCooldown = 2;
    }
    this.cameraController.setSettings({
      distance: settings.cameraDistance,
      sensitivity: settings.cameraSensitivity
    });
  }

  setDimension(dimension, immediate = false) {
    this._targetDim = dimension;
    if (immediate) {
      this._dimBlend = dimension === Dimension.SHADOW ? 1 : 0;
      this._applyDimensionPalette(this._dimBlend);
    }
  }

  _applyDimensionPalette(t) {
    const L = this._palette.light;
    const S = this._palette.shadow;

    this.scene.fog.color.copy(this._tmpColor.copy(L.fog).lerp(S.fog, t));
    this.scene.fog.density = THREE.MathUtils.lerp(0.015, 0.019, t);
    this.renderer.setClearColor(this.scene.fog.color);

    this.hemiLight.color.copy(this._tmpColor.copy(L.ambient).lerp(S.ambient, t));
    this.keyLight.color.copy(this._tmpColor.copy(L.key).lerp(S.key, t));
    this.rimLight.color.copy(this._tmpColor.copy(L.rim).lerp(S.rim, t));

    if (this.motesMat) {
      this.motesMat.color.copy(this._tmpColor.copy(L.main).lerp(S.main, t));
    }
    if (this.ruinMat) {
      this.ruinMat.emissive.copy(this._tmpColor.copy(L.ruinEmissive).lerp(S.ruinEmissive, t));
    }
    if (this.ruinGlowMat) {
      this.ruinGlowMat.color.copy(this._tmpColor.copy(L.main).lerp(S.main, t));
    }
    if (this.starMat) {
      this.starMat.opacity = t * 0.9;
    }

    // Sky dome gradient (per-vertex; t precomputed once)
    const topC = this._tmpColor.copy(L.skyTop).lerp(S.skyTop, t);
    const topR = topC.r;
    const topG = topC.g;
    const topB = topC.b;
    const botC = this._tmpColor.copy(L.skyBottom).lerp(S.skyBottom, t);
    const botR = botC.r;
    const botG = botC.g;
    const botB = botC.b;
    const col = this.skyDome.geometry.attributes.color;
    const skyT = this._skyT;
    for (let i = 0; i < skyT.length; i++) {
      const v = skyT[i];
      col.setXYZ(
        i,
        botR + (topR - botR) * v,
        botG + (topG - botG) * v,
        botB + (topB - botB) * v
      );
    }
    col.needsUpdate = true;
  }

  triggerShake(magnitude = 0.09, duration = 0.16) {
    this.cameraController.triggerShake(magnitude, duration);
  }

  snapCameraTo(playerPos) {
    this.cameraController.resetOrientation();
    this.cameraController.snapTo(playerPos);
  }

  _updateAdaptiveResolution(dt) {
    if (!this.preset.adaptiveResolution) return;
    this._perfElapsed += dt;
    this._perfFrames += 1;
    if (this._perfElapsed < 1.0) return;

    const avg = this._perfElapsed / this._perfFrames;
    this._perfElapsed = 0;
    this._perfFrames = 0;

    if (this._perfCooldown > 0) {
      this._perfCooldown -= 1;
      return;
    }

    const deviceDpr = window.devicePixelRatio || 1;
    const minDpr = Math.min(deviceDpr, Math.max(0.6, this.preset.minDpr || 0.75));
    const maxDpr = Math.min(deviceDpr, this.preset.maxDpr);

    // Sustained frame time over ~24ms -> step resolution down; very fast -> gently step back up.
    if (avg > 1 / 42 && this._currentDpr > minDpr + 0.01) {
      this._setPixelRatio(Math.max(minDpr, this._currentDpr - 0.15));
      this._perfCooldown = 2;
    } else if (avg < 1 / 57 && this._currentDpr < maxDpr - 0.01) {
      this._setPixelRatio(Math.min(maxDpr, this._currentDpr + 0.1));
      this._perfCooldown = 4;
    }
  }

  update(dt, elapsed, playerPos, input = null, solids = [], reducedMotion = false) {
    this._updateAdaptiveResolution(dt);

    const target = this._targetDim === Dimension.SHADOW ? 1 : 0;
    if (Math.abs(this._dimBlend - target) > 0.001) {
      const speed = reducedMotion ? 22 : 6.8;
      this._dimBlend = THREE.MathUtils.lerp(this._dimBlend, target, 1 - Math.exp(-speed * dt));
      this._applyDimensionPalette(this._dimBlend);
    }

    for (let i = 0; i < this.bgRuins.length; i++) {
      const r = this.bgRuins[i];
      r.mesh.position.y = r.baseY + Math.sin(elapsed * r.speed + r.phase) * 0.4;
    }

    if (this.motes) {
      const dir = this._dimBlend < 0.5 ? 1 : -0.6;
      const arr = this.motes.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += dt * 0.48 * dir;
        if (arr[i] > 15) arr[i] = -6;
        if (arr[i] < -6) arr[i] = 15;
      }
      this.motes.geometry.attributes.position.needsUpdate = true;
      this.motes.position.x = this.camera.position.x * 0.45;
    }

    if (playerPos) {
      this.cameraController.update(dt, playerPos, input, solids, reducedMotion);
      this.keyLight.position.set(playerPos.x + 12, playerPos.y + 20, playerPos.z + 12);
      this.keyLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
      this.skyDome.position.copy(this.camera.position);
      if (this.starField) {
        this.starField.position.copy(this.camera.position);
        this.starField.rotation.y = elapsed * 0.008;
      }
    }
  }

  render() {
    if (this.usePost && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  clearWorld() {
    while (this.worldGroup.children.length > 0) {
      const obj = this.worldGroup.children.pop();
      obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
  }

  _onResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  _onContextLost(event) {
    event.preventDefault();
  }

  _onContextRestored() {
    // Three.js re-initializes GPU resources automatically on the next render.
    this._perfCooldown = 2;
  }

  dispose() {
    window.removeEventListener("resize", this._onResize);
    this.renderer.domElement.removeEventListener("webglcontextlost", this._onContextLost);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this._onContextRestored);
    this.clearWorld();
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.skyDome?.geometry.dispose();
    this.skyMat?.dispose();
    this.starField?.geometry.dispose();
    this.starMat?.dispose();
    this.motes?.geometry.dispose();
    this.motesMat?.dispose();
    this.ruinMat?.dispose();
    this.ruinGlowMat?.dispose();
    this.renderer.dispose();
  }
}
