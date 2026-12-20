import * as THREE from "three";
import { GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Smooth third-person orbit-follow camera with:
 * - Mouse & touch drag rotation
 * - Adjustable distance & sensitivity
 * - Solid geometry collision avoidance (never clips inside walls/platforms)
 * - Subtle screen shake
 */
export class CameraController {
  constructor(camera, { distance = GAME_CONFIG.camera.defaultDistance, sensitivity = 1.0 } = {}) {
    this.camera = camera;
    this.distance = THREE.MathUtils.clamp(
      distance,
      GAME_CONFIG.camera.minDistance,
      GAME_CONFIG.camera.maxDistance
    );
    this.sensitivity = sensitivity;

    // Default angle looks slightly down & rightward along the campaign path (+X)
    this.yaw = 0.0; // 0 = behind -Z looking +Z, or let's orient so +X is right on screen: yaw = 0 puts camera at +Z
    this.pitch = GAME_CONFIG.camera.defaultPitch;

    this._pivot = new THREE.Vector3();
    this._desiredCam = new THREE.Vector3();
    this._currentCam = new THREE.Vector3();
    this._safeCam = new THREE.Vector3();
    this._shakeTime = 0;
    this._shakeDuration = 0.18;
    this._shakeMagnitude = 0;
    this._fovPulse = 0;
    this.baseFov = camera.fov;
  }

  /** Brief field-of-view kick used on dimension shifts. */
  addFovPulse(amount = GAME_CONFIG.camera.shiftFovPulse) {
    this._fovPulse = Math.min(14, this._fovPulse + amount);
  }

  setSettings({ distance, sensitivity }) {
    if (typeof distance === "number") {
      this.distance = THREE.MathUtils.clamp(
        distance,
        GAME_CONFIG.camera.minDistance,
        GAME_CONFIG.camera.maxDistance
      );
    }
    if (typeof sensitivity === "number") {
      this.sensitivity = sensitivity;
    }
  }

  resetOrientation() {
    this.yaw = 0.0;
    this.pitch = GAME_CONFIG.camera.defaultPitch;
  }

  snapTo(target) {
    this._pivot.set(target.x, target.y + GAME_CONFIG.camera.lookOffsetY, target.z);
    this._computeDesired(this._currentCam);
    this.camera.position.copy(this._currentCam);
    this.camera.lookAt(this._pivot);
  }

  triggerShake(magnitude = 0.09, duration = 0.16) {
    this._shakeMagnitude = Math.max(this._shakeMagnitude, magnitude);
    this._shakeDuration = Math.max(this._shakeDuration, duration);
    this._shakeTime = Math.max(this._shakeTime, duration);
  }

  _computeDesired(outVec) {
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const ox = Math.sin(this.yaw) * cosPitch * this.distance;
    const oy = sinPitch * this.distance;
    const oz = Math.cos(this.yaw) * cosPitch * this.distance;
    outVec.set(this._pivot.x + ox, this._pivot.y + oy, this._pivot.z + oz);
  }

  /**
   * Ray-AABB segment check from pivot to desired camera position against active solids
   * so camera pulls forward smoothly rather than clipping through solid geometry.
   */
  _resolveCollision(pivot, desired, solids, out = this._safeCam) {
    const dirX = desired.x - pivot.x;
    const dirY = desired.y - pivot.y;
    const dirZ = desired.z - pivot.z;
    const fullDist = Math.hypot(dirX, dirY, dirZ);
    if (fullDist < 0.01) return out.copy(desired);

    let minT = 1.0;
    const margin = 0.35;

    for (const s of solids) {
      // Only clip against walls/gates or tall blocks; thin floor slabs beneath feet don't block camera
      if (s.height < 0.9 && s.y < pivot.y - 0.3) continue;

      const minX = s.x - s.width / 2 - margin;
      const maxX = s.x + s.width / 2 + margin;
      const minY = s.y - s.height / 2 - margin;
      const maxY = s.y + s.height / 2 + margin;
      const minZ = s.z - s.depth / 2 - margin;
      const maxZ = s.z + s.depth / 2 + margin;

      const t = this._intersectRayAABB(
        pivot.x,
        pivot.y,
        pivot.z,
        dirX,
        dirY,
        dirZ,
        minX,
        maxX,
        minY,
        maxY,
        minZ,
        maxZ
      );
      if (t !== null && t > 0.05 && t < minT) {
        minT = t;
      }
    }

    if (minT < 1.0) {
      const safeT = Math.max(0.25, minT - 0.05);
      return out.set(
        pivot.x + dirX * safeT,
        pivot.y + dirY * safeT,
        pivot.z + dirZ * safeT
      );
    }
    return out.copy(desired);
  }

  _intersectRayAABB(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ) {
    let tmin = 0;
    let tmax = 1;

    const axes = [
      [ox, dx, minX, maxX],
      [oy, dy, minY, maxY],
      [oz, dz, minZ, maxZ]
    ];

    for (const [o, d, bmin, bmax] of axes) {
      if (Math.abs(d) < 1e-6) {
        if (o < bmin || o > bmax) return null;
      } else {
        let t1 = (bmin - o) / d;
        let t2 = (bmax - o) / d;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  /**
   * Returns camera-forward and camera-right unit vectors projected onto XZ plane
   * so WASD / Joystick movement always aligns naturally with the camera perspective.
   */
  getBasisXZ() {
    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    return { forwardX, forwardZ, rightX, rightZ };
  }

  update(dt, target, input, solids = [], reducedMotion = false) {
    if (input) {
      this.yaw -= input.camYaw * 0.0055 * this.sensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch + input.camPitch * 0.0045 * this.sensitivity,
        GAME_CONFIG.camera.minPitch,
        GAME_CONFIG.camera.maxPitch
      );
    }

    const alpha = 1 - Math.exp(-GAME_CONFIG.camera.smoothSpeed * dt);
    const targetPivotX = target.x;
    const targetPivotY = target.y + GAME_CONFIG.camera.lookOffsetY;
    const targetPivotZ = target.z;

    this._pivot.x = THREE.MathUtils.lerp(this._pivot.x, targetPivotX, alpha);
    this._pivot.y = THREE.MathUtils.lerp(this._pivot.y, targetPivotY, alpha);
    this._pivot.z = THREE.MathUtils.lerp(this._pivot.z, targetPivotZ, alpha);

    this._computeDesired(this._desiredCam);
    const collisionSafe = this._resolveCollision(this._pivot, this._desiredCam, solids);

    this._currentCam.lerp(collisionSafe, alpha);
    this.camera.position.copy(this._currentCam);

    if (this._shakeTime > 0 && !reducedMotion) {
      this._shakeTime -= dt;
      const fade = Math.max(0, this._shakeTime / Math.max(0.01, this._shakeDuration));
      const mag = this._shakeMagnitude * fade * fade;
      this.camera.position.x += (Math.random() * 2 - 1) * mag * 0.7;
      this.camera.position.y += (Math.random() * 2 - 1) * mag * 0.7;
      if (this._shakeTime <= 0) {
        this._shakeMagnitude = 0;
        this._shakeDuration = 0.18;
      }
    }

    this.camera.lookAt(this._pivot);

    // Dynamic FOV: subtle speed boost when sprinting + brief kick on dimension shift
    const speed = target && Number.isFinite(target.vx) ? Math.hypot(target.vx, target.vz) : 0;
    const runRatio = THREE.MathUtils.clamp(
      (speed - 5.0) / Math.max(0.1, GAME_CONFIG.player.runSpeed - 5.0),
      0,
      1
    );
    if (this._fovPulse > 0) {
      this._fovPulse = Math.max(0, this._fovPulse - dt * 18);
    }
    const targetFov = this.baseFov + runRatio * GAME_CONFIG.camera.runFovBoost + this._fovPulse;
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-9 * dt));
      this.camera.updateProjectionMatrix();
    }
  }
}
