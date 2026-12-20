export const PlayerAnimState = Object.freeze({
  IDLE: "idle",
  WALK: "walk",
  RUN: "run",
  JUMP: "jump",
  FALL: "fall",
  LAND: "land",
  SHIFT: "shift",
  VICTORY: "victory",
  DEFEAT: "defeat"
});

export class PlayerState {
  constructor() {
    this.current = PlayerAnimState.IDLE;
    this.stateTimer = 0;
    this.shiftAnimTimer = 0;
    this.landAnimTimer = 0;
    this.defeatTimer = 0;
    this.victory = false;
    this.spinTimer = 0;
    this.spinDuration = 0.46;
  }

  triggerShift() {
    this.shiftAnimTimer = 0.28;
  }

  triggerLand() {
    this.landAnimTimer = 0.14;
  }

  triggerDoubleJump() {
    this.spinTimer = this.spinDuration;
  }

  isSpinning() {
    return this.spinTimer > 0;
  }

  getSpinProgress() {
    if (this.spinTimer <= 0) return 0;
    return 1 - this.spinTimer / this.spinDuration;
  }

  triggerDefeat(duration = 0.85) {
    this.defeatTimer = duration;
  }

  triggerVictory() {
    this.victory = true;
  }

  reset() {
    this.current = PlayerAnimState.IDLE;
    this.stateTimer = 0;
    this.shiftAnimTimer = 0;
    this.landAnimTimer = 0;
    this.defeatTimer = 0;
    this.victory = false;
    this.spinTimer = 0;
  }

  update(dt, { grounded, speedXZ, vy, isRunning }) {
    this.stateTimer += dt;
    if (this.shiftAnimTimer > 0) this.shiftAnimTimer = Math.max(0, this.shiftAnimTimer - dt);
    if (this.landAnimTimer > 0) this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);
    if (this.defeatTimer > 0) this.defeatTimer = Math.max(0, this.defeatTimer - dt);
    if (this.spinTimer > 0) this.spinTimer = Math.max(0, this.spinTimer - dt);

    let next = PlayerAnimState.IDLE;
    if (this.victory) {
      next = PlayerAnimState.VICTORY;
    } else if (this.defeatTimer > 0) {
      next = PlayerAnimState.DEFEAT;
    } else if (this.shiftAnimTimer > 0) {
      next = PlayerAnimState.SHIFT;
    } else if (!grounded) {
      next = vy >= 0 ? PlayerAnimState.JUMP : PlayerAnimState.FALL;
    } else if (this.landAnimTimer > 0) {
      next = PlayerAnimState.LAND;
    } else if (speedXZ > 0.35) {
      next = isRunning && speedXZ > 5.5 ? PlayerAnimState.RUN : PlayerAnimState.WALK;
    }

    if (next !== this.current) {
      this.current = next;
      this.stateTimer = 0;
    }
    return this.current;
  }
}
