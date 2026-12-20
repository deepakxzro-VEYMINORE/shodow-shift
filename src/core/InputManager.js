const PAD_DEADZONE = 0.18;
const PAD_CAMERA_SPEED = 9.0;

function applyDeadzone(value, deadzone) {
  if (!Number.isFinite(value)) return 0;
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  return Math.sign(value) * ((abs - deadzone) / (1 - deadzone));
}

/**
 * Unified input: keyboard, touch (virtual joystick + buttons), pointer camera drag,
 * and standard-mapped gamepads.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();

    // Virtual joystick vector [-1..1]
    this.joyX = 0;
    this.joyY = 0;
    this.touchJump = false;
    this.touchRun = false;

    // Accumulated camera rotation deltas (pixels / synthetic units)
    this._camDeltaYaw = 0;
    this._camDeltaPitch = 0;

    this._prevJumpHeld = false;
    this._prevPadShift = false;
    this._prevPadPause = false;
    this._shiftRequested = false;
    this._pauseRequested = false;
    this._retryRequested = false;
    this._lastShiftTime = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  _onKeyDown(e) {
    const code = e.code;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
      if (document.activeElement === document.body) {
        e.preventDefault();
      }
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (!wasDown) {
      if (code === "KeyQ" || code === "KeyE") {
        this.triggerShift();
      } else if (code === "Escape" || code === "KeyP") {
        this._pauseRequested = true;
      } else if (code === "KeyR") {
        this._retryRequested = true;
      }
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  _onBlur() {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchJump = false;
    this.touchRun = false;
  }

  setJoystick(x, y) {
    this.joyX = x;
    this.joyY = y;
  }

  setTouchJump(active) {
    this.touchJump = Boolean(active);
  }

  setTouchRun(active) {
    this.touchRun = Boolean(active);
  }

  addCameraDelta(dyaw, dpitch) {
    this._camDeltaYaw += dyaw;
    this._camDeltaPitch += dpitch;
  }

  triggerShift() {
    const now = performance.now();
    if (now - this._lastShiftTime < 170) return;
    this._lastShiftTime = now;
    this._shiftRequested = true;
  }

  triggerPause() {
    this._pauseRequested = true;
  }

  _readGamepad() {
    if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return null;
    try {
      const pads = navigator.getGamepads();
      if (!pads) return null;
      for (const pad of pads) {
        if (pad && pad.connected !== false && pad.buttons && pad.buttons.length >= 10) {
          return pad;
        }
      }
    } catch {
      // Gamepad API can throw in restricted iframes — ignore.
    }
    return null;
  }

  sample(controlSensitivity = 1.0) {
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA");
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD");
    const forward = this.keys.has("ArrowUp") || this.keys.has("KeyW");
    const backward = this.keys.has("ArrowDown") || this.keys.has("KeyS");

    let kx = (right ? 1 : 0) - (left ? 1 : 0);
    let ky = (backward ? 1 : 0) - (forward ? 1 : 0);

    let moveX = Math.abs(this.joyX) > 0.08 ? this.joyX * controlSensitivity : kx;
    let moveZ = Math.abs(this.joyY) > 0.08 ? this.joyY * controlSensitivity : ky;

    let padJump = false;
    let padRun = false;
    let padYaw = 0;
    let padPitch = 0;

    const pad = this._readGamepad();
    if (pad) {
      const lsX = applyDeadzone(pad.axes[0] ?? 0, PAD_DEADZONE);
      const lsY = applyDeadzone(pad.axes[1] ?? 0, PAD_DEADZONE);
      const rsX = applyDeadzone(pad.axes[2] ?? 0, PAD_DEADZONE);
      const rsY = applyDeadzone(pad.axes[3] ?? 0, PAD_DEADZONE);

      const dpadX = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
      const dpadY = (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);

      if (Math.abs(lsX) > 0.01 || Math.abs(lsY) > 0.01) {
        moveX = lsX * controlSensitivity;
        moveZ = lsY * controlSensitivity;
      } else if (dpadX !== 0 || dpadY !== 0) {
        moveX = dpadX;
        moveZ = dpadY;
      }

      padJump = Boolean(pad.buttons[0]?.pressed);
      padRun = Boolean(
        pad.buttons[10]?.pressed ||
          pad.buttons[6]?.pressed ||
          (pad.buttons[7]?.value ?? 0) > 0.5 ||
          Math.hypot(lsX, lsY) > 0.85
      );

      // Right stick camera look (scaled to match pixel-drag camera deltas)
      if (Math.abs(rsX) > 0.01 || Math.abs(rsY) > 0.01) {
        padYaw = rsX * PAD_CAMERA_SPEED;
        padPitch = rsY * PAD_CAMERA_SPEED * 0.8;
      }

      const padShiftHeld = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed);
      if (padShiftHeld && !this._prevPadShift) {
        this.triggerShift();
      }
      this._prevPadShift = padShiftHeld;

      const padStartHeld = Boolean(pad.buttons[9]?.pressed);
      if (padStartHeld && !this._prevPadPause) {
        this._pauseRequested = true;
      }
      this._prevPadPause = padStartHeld;
    } else {
      this._prevPadShift = false;
      this._prevPadPause = false;
    }

    // Clamp radial length <= 1
    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const runHeld =
      this.touchRun ||
      padRun ||
      this.keys.has("ShiftLeft") ||
      this.keys.has("ShiftRight") ||
      Math.hypot(this.joyX, this.joyY) > 0.85;

    const jumpHeld = this.touchJump || padJump || this.keys.has("Space");
    const jumpPressed = jumpHeld && !this._prevJumpHeld;
    const jumpReleased = !jumpHeld && this._prevJumpHeld;
    this._prevJumpHeld = jumpHeld;

    const shift = this._shiftRequested;
    this._shiftRequested = false;

    const pause = this._pauseRequested;
    this._pauseRequested = false;

    const retry = this._retryRequested;
    this._retryRequested = false;

    const camYaw = this._camDeltaYaw + padYaw;
    const camPitch = this._camDeltaPitch + padPitch;
    this._camDeltaYaw = 0;
    this._camDeltaPitch = 0;

    return {
      moveX,
      moveZ,
      runHeld,
      jumpHeld,
      jumpPressed,
      jumpReleased,
      shift,
      pause,
      retry,
      camYaw,
      camPitch
    };
  }

  dispose() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }
}
