import { GAME_CONFIG } from "../config/gameConfig.js";
import { PlayerState } from "./PlayerState.js";

/**
 * Full 3D third-person platformer physics controller:
 * - Camera-relative XZ walking and running
 * - Grounded jump + balanced double jump (never triggers accidentally)
 * - Coyote time + jump buffering
 * - Axis-separated AABB collision resolution in X, Z, and Y
 * - Moving platform carry (X, Y, Z)
 * - Edge detection + health/invulnerability + respawn
 */
export class PlayerController {
  constructor() {
    const p = GAME_CONFIG.player;
    this.width = p.width;
    this.height = p.height;
    this.depth = p.depth;

    this.x = 0;
    this.y = 1;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facingYaw = Math.PI / 2;

    this.grounded = false;
    this.nearEdge = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsUsed = 0;
    this.maxJumps = 2;
    this.groundEntity = null;

    this.health = p.maxHealth;
    this.maxHealth = p.maxHealth;
    this.invulnTimer = 0;

    this.dead = false;
    this.respawnTimer = 0;
    this.locked = false;

    this.state = new PlayerState();
  }

  spawnAt(point, resetHealth = false) {
    this.x = point.x;
    this.y = point.y;
    this.z = point.z ?? 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.grounded = false;
    this.nearEdge = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsUsed = 0;
    this.groundEntity = null;
    this.dead = false;
    this.respawnTimer = 0;
    this.locked = false;
    this.invulnTimer = 0.6;
    if (resetHealth) {
      this.health = this.maxHealth;
    }
    this.state.reset();
  }

  takeDamage(amount = 1, knockX = 0, knockZ = 0) {
    if (this.dead || this.invulnTimer > 0 || this.locked) {
      return { damaged: false, defeated: false };
    }
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = GAME_CONFIG.player.invulnTime;

    if (this.health <= 0) {
      this.kill();
      return { damaged: true, defeated: true };
    }

    this.vx = knockX;
    this.vz = knockZ;
    this.vy = 5.4;
    this.grounded = false;
    return { damaged: true, defeated: false };
  }

  kill() {
    if (this.dead) return;
    this.dead = true;
    this.respawnTimer = GAME_CONFIG.player.respawnDelay;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.state.triggerDefeat(GAME_CONFIG.player.respawnDelay);
  }

  bounce(impulse = 9.5) {
    this.vy = impulse;
    this.grounded = false;
    this.jumpsUsed = 1; // Allow one air jump after bouncing off an enemy
    this.state.triggerDoubleJump();
  }

  getShadowFloorY(solids) {
    let bestY = null;
    const halfW = this.width * 0.4;
    const halfD = this.depth * 0.4;
    for (const s of solids) {
      const top = s.y + s.height / 2;
      if (top > this.y + 0.1) continue;
      if (
        this.x + halfW > s.x - s.width / 2 &&
        this.x - halfW < s.x + s.width / 2 &&
        this.z + halfD > s.z - s.depth / 2 &&
        this.z - halfD < s.z + s.depth / 2
      ) {
        if (bestY === null || top > bestY) {
          bestY = top;
        }
      }
    }
    return bestY;
  }

  step(dt, input, solids, basis = { forwardX: 0, forwardZ: -1, rightX: 1, rightZ: 0 }, callbacks = {}) {
    const cfg = GAME_CONFIG.player;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (this.locked) {
      this.state.update(dt, { grounded: true, speedXZ: 0, vy: 0, isRunning: false });
      return { fellOut: false, respawnReady: false };
    }

    if (this.dead) {
      this.respawnTimer -= dt;
      this.state.update(dt, { grounded: false, speedXZ: 0, vy: 0, isRunning: false });
      return { fellOut: false, respawnReady: this.respawnTimer <= 0 };
    }

    // Carry with moving platform beneath feet
    if (this.grounded && this.groundEntity) {
      this.x += this.groundEntity.dx || 0;
      this.y += this.groundEntity.dy || 0;
      this.z += this.groundEntity.dz || 0;
    }

    // Convert input (moveX = right, moveZ = down/back) into world XZ via camera basis
    const wishX = input.moveX * basis.rightX + (-input.moveZ) * basis.forwardX;
    const wishZ = input.moveX * basis.rightZ + (-input.moveZ) * basis.forwardZ;
    const wishMag = Math.hypot(wishX, wishZ);
    const normX = wishMag > 0.01 ? wishX / wishMag : 0;
    const normZ = wishMag > 0.01 ? wishZ / wishMag : 0;

    const topSpeed = input.runHeld ? cfg.runSpeed : cfg.walkSpeed;
    const accel = this.grounded ? cfg.groundAccel : cfg.airAccel;
    const decel = this.grounded ? cfg.groundDecel : cfg.airDecel;

    if (wishMag > 0.05) {
      const targetVx = normX * topSpeed * Math.min(1, wishMag);
      const targetVz = normZ * topSpeed * Math.min(1, wishMag);
      this.vx = this._moveToward(this.vx, targetVx, accel * dt);
      this.vz = this._moveToward(this.vz, targetVz, accel * dt);
      this.facingYaw = Math.atan2(normX, normZ);
    } else {
      this.vx = this._moveToward(this.vx, 0, decel * dt);
      this.vz = this._moveToward(this.vz, 0, decel * dt);
    }

    // Coyote time & jump buffer
    if (this.grounded) {
      this.coyoteTimer = cfg.coyoteTime;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = cfg.jumpBufferTime;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0 && this.jumpsUsed === 0) {
        this.vy = cfg.jumpVelocity;
        this.grounded = false;
        this.groundEntity = null;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 1;
        if (callbacks.onJump) callbacks.onJump(false);
      } else if (this.jumpsUsed < this.maxJumps && input.jumpPressed) {
        this.vy = cfg.doubleJumpVelocity;
        this.grounded = false;
        this.groundEntity = null;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 2;
        if (callbacks.onJump) callbacks.onJump(true);
      }
    }

    // Variable jump height cut
    if (input.jumpReleased && this.vy > 2.2) {
      this.vy *= cfg.jumpCutMultiplier;
    }

    // Gravity
    this.vy = Math.max(cfg.maxFallSpeed, this.vy + cfg.gravity * dt);

    const halfW = this.width / 2;
    const halfD = this.depth / 2;

    // Resolve X
    this.x += this.vx * dt;
    for (const s of solids) {
      if (!this._overlapsY(s, 0.06) || !this._overlapsZ(s, 0.04)) continue;
      const sx1 = s.x - s.width / 2;
      const sx2 = s.x + s.width / 2;
      if (this.x + halfW > sx1 && this.x - halfW < sx2) {
        if (this.vx > 0) {
          this.x = sx1 - halfW;
          this.vx = 0;
        } else if (this.vx < 0) {
          this.x = sx2 + halfW;
          this.vx = 0;
        }
      }
    }

    // Resolve Z
    this.z += this.vz * dt;
    for (const s of solids) {
      if (!this._overlapsY(s, 0.06) || !this._overlapsX(s, 0.04)) continue;
      const sz1 = s.z - s.depth / 2;
      const sz2 = s.z + s.depth / 2;
      if (this.z + halfD > sz1 && this.z - halfD < sz2) {
        if (this.vz > 0) {
          this.z = sz1 - halfD;
          this.vz = 0;
        } else if (this.vz < 0) {
          this.z = sz2 + halfD;
          this.vz = 0;
        }
      }
    }

    // Resolve Y
    const wasGrounded = this.grounded;
    this.grounded = false;
    this.groundEntity = null;

    this.y += this.vy * dt;
    for (const s of solids) {
      if (!this._overlapsX(s, 0.03) || !this._overlapsZ(s, 0.03)) continue;
      const sy1 = s.y - s.height / 2;
      const sy2 = s.y + s.height / 2;

      if (this.y < sy2 && this.y + this.height > sy1) {
        if (this.vy <= 0 && this.y >= sy2 - 0.62) {
          this.y = sy2;
          this.vy = 0;
          this.grounded = true;
          this.groundEntity = s;
        } else if (this.vy > 0 && this.y + this.height <= sy1 + 0.58) {
          this.y = sy1 - this.height;
          this.vy = 0;
        }
      }
    }

    // Edge detection when grounded
    this.nearEdge = false;
    if (this.grounded && this.groundEntity) {
      const s = this.groundEntity;
      const marginX = Math.min(
        Math.abs(this.x - (s.x - s.width / 2)),
        Math.abs((s.x + s.width / 2) - this.x)
      );
      const marginZ = Math.min(
        Math.abs(this.z - (s.z - s.depth / 2)),
        Math.abs((s.z + s.depth / 2) - this.z)
      );
      this.nearEdge = marginX < 0.35 || marginZ < 0.35;
    }

    if (this.grounded && !wasGrounded) {
      this.state.triggerLand();
      if (callbacks.onLand) callbacks.onLand();
    }

    const speedXZ = Math.hypot(this.vx, this.vz);
    if (this.grounded && speedXZ > 1.3 && callbacks.onStep) {
      callbacks.onStep(input.runHeld);
    }

    this.state.update(dt, {
      grounded: this.grounded,
      speedXZ,
      vy: this.vy,
      isRunning: input.runHeld
    });

    return {
      fellOut: this.y < -11.5,
      respawnReady: false
    };
  }

  _moveToward(val, target, maxDelta) {
    if (Math.abs(target - val) <= maxDelta) return target;
    return val + Math.sign(target - val) * maxDelta;
  }

  _overlapsX(s, inset = 0) {
    return (
      this.x + this.width / 2 > s.x - s.width / 2 + inset &&
      this.x - this.width / 2 < s.x + s.width / 2 - inset
    );
  }

  _overlapsY(s, inset = 0) {
    return (
      this.y + this.height > s.y - s.height / 2 + inset &&
      this.y < s.y + s.height / 2 - inset
    );
  }

  _overlapsZ(s, inset = 0) {
    return (
      this.z + this.depth / 2 > s.z - s.depth / 2 + inset &&
      this.z - this.depth / 2 < s.z + s.depth / 2 - inset
    );
  }
}
