import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";
import { CAMPAIGN_LEVELS } from "../levels/campaign.js";
import { formatTime, formatGradeLabel } from "../utils/format.js";

/**
 * Full INVICTUS UI + Multi-Touch Mobile Controls (Virtual Joystick + Run + Jump + Shift + Camera Drag):
 * 1. Splash screen
 * 2. Main menu (with Credits modal)
 * 3. Level selection
 * 4. Gameplay HUD (crystals, hearts, level, dimension indicator, boss bar, best time, fullscreen, pause)
 * 5. Pause menu
 * 6. Settings (music, sfx, mute, quality, camera distance/sensitivity, control sensitivity, left-handed, haptics, large text, reduced motion)
 * 7. Level completion (grade, crystals, time, par, best, new-best badge)
 * 8. Game-over screen
 * 9. Campaign completion screen
 */
export class UIManager {
  constructor(root, { saveManager, audioManager, inputManager, handlers }) {
    this.root = root;
    this.saveManager = saveManager;
    this.audio = audioManager;
    this.input = inputManager;
    this.handlers = handlers;

    this._toastTimer = null;
    this._levelIntroTimer = null;
    this._splashTimers = null;
    this._settingsReturn = "title";
    this._creditsReturn = "title";
    this._lastHealth = null;
    this._cleanups = [];

    this._renderShell();
    this._bindEvents();
    this._bindCameraDrag();
    this._initFullscreen();
    this._initTouchDetection();
    this.applySettings(this.saveManager.getSettings());
  }

  _renderShell() {
    this.root.innerHTML = `
      <!-- Camera Drag Zone (behind HUD & touch controls) -->
      <div id="camera-drag-zone" class="camera-drag-zone hidden"></div>

      <!-- Full-screen feedback layers -->
      <div id="dim-wash" class="dim-wash" aria-hidden="true"></div>
      <div id="low-health-vignette" class="low-health-vignette" aria-hidden="true"></div>

      <!-- 4. Gameplay HUD -->
      <div id="hud" class="hud hidden">
        <div class="hud-left">
          <div class="brand-badge">INVICTUS</div>
          <div class="level-chip" id="hud-level-name">1 · Awakening</div>
          <div class="health-pill" id="hud-health" aria-label="Health">♥♥♥</div>
        </div>

        <div class="hud-center">
          <div id="dimension-pill" class="dimension-pill is-light" aria-live="polite">
            <span class="dim-icon" id="dim-icon">◆</span>
            <span class="dim-text" id="dim-text">LIGHT</span>
          </div>
        </div>

        <div class="hud-right">
          <div class="stat-pill best-pill hidden" id="hud-best-pill" title="Best Time">
            <span class="best-icon">★</span>
            <span id="hud-best">--:--</span>
          </div>
          <div class="stat-pill" title="Energy Crystals">
            <span class="crystal-icon">✦</span>
            <span id="hud-crystals">0 / 3</span>
          </div>
          <div class="stat-pill timer-pill" id="hud-timer">00:00</div>
          <button id="btn-fullscreen" class="icon-btn" title="Fullscreen" aria-label="Toggle Fullscreen">⛶</button>
          <button id="btn-retry-hud" class="icon-btn" title="Restart Level (R)" aria-label="Restart Level">↻</button>
          <button id="btn-pause" class="icon-btn" title="Pause (Esc)" aria-label="Pause">❚❚</button>
        </div>
      </div>

      <!-- Boss Health Bar -->
      <div id="boss-bar" class="boss-bar hidden">
        <span class="boss-label" id="boss-label">FINAL GUARDIAN</span>
        <div class="boss-track"><div class="boss-fill" id="boss-fill"></div></div>
      </div>

      <!-- Objective / Tutorial Prompt Banner -->
      <div id="prompt-banner" class="prompt-banner hidden" aria-live="polite"></div>

      <!-- Level Intro Card -->
      <div id="level-intro" class="level-intro hidden" aria-live="polite">
        <div class="level-intro-tag" id="level-intro-tag">SANCTUM 01</div>
        <div class="level-intro-name" id="level-intro-name">Awakening</div>
        <div class="level-intro-obj" id="level-intro-obj"></div>
        <div class="level-intro-meta" id="level-intro-meta"></div>
      </div>

      <!-- Feedback Toast -->
      <div id="feedback-toast" class="feedback-toast hidden" role="status" aria-live="polite"></div>

      <!-- Red edge vignette on unsafe switch / hit -->
      <div id="reject-flash" class="reject-flash"></div>

      <!-- Mobile Multi-Touch Controls: Left Virtual Joystick + Right Run/Shift/Jump -->
      <div id="touch-controls" class="touch-controls hidden">
        <div class="joystick-base" id="joystick-base" aria-label="Movement Joystick">
          <div class="joystick-knob" id="joystick-knob"></div>
        </div>
        <div class="touch-group touch-actions" id="touch-group-actions">
          <button class="touch-btn touch-run" id="touch-run" aria-label="Run">RUN</button>
          <button class="touch-btn touch-shift" id="touch-shift" aria-label="Shift Dimension">
            <span class="touch-shift-glyph">◈</span>
            <span class="touch-shift-label">SHIFT</span>
          </button>
          <button class="touch-btn touch-jump" id="touch-jump" aria-label="Jump">▲</button>
        </div>
      </div>

      <!-- 1. Splash Screen -->
      <div id="screen-splash" class="screen overlay-screen hidden">
        <div class="intro-stage">
          <div class="intro-line" id="intro-line"></div>
          <div class="intro-core" id="intro-core">
            <div class="core-half core-light"></div>
            <div class="core-half core-shadow"></div>
          </div>
          <p class="intro-narrator" id="intro-narrator"></p>
          <div class="intro-title-block hidden" id="intro-title-block">
            <div class="studio-tag">INVICTUS GAME STUDIO</div>
            <h1>SHADOW SHIFT</h1>
            <p>A journey through two realities.</p>
          </div>
        </div>
        <button id="btn-skip-splash" class="ghost-btn skip-btn">Skip →</button>
      </div>

      <!-- 2. Main Menu -->
      <div id="screen-title" class="screen overlay-screen hidden">
        <div class="panel title-panel">
          <div class="studio-tag">INVICTUS GAME STUDIO</div>
          <h1 class="game-title">SHADOW SHIFT</h1>
          <p class="game-subtitle">Two overlapping realities. One shift beneath your feet.</p>

          <div class="title-stats" id="title-stats"></div>

          <div class="title-actions">
            <button id="btn-play" class="primary-btn" data-autofocus>Play Campaign</button>
            <button id="btn-levels" class="secondary-btn">Level Selection</button>
            <button id="btn-title-settings" class="secondary-btn">Settings</button>
            <div class="title-row">
              <button id="btn-credits" class="ghost-btn">Credits</button>
              <button id="btn-title-fullscreen" class="ghost-btn" data-fs-style="label">Fullscreen</button>
            </div>
          </div>

          <div class="controls-hint">
            <span>Move: <kbd>WASD</kbd></span>
            <span>Run: <kbd>Shift</kbd></span>
            <span>Jump: <kbd>Space</kbd></span>
            <span>Shift Dimension: <kbd>Q</kbd></span>
            <span>Look: Drag</span>
            <span>Gamepad: Supported</span>
          </div>
          <div class="title-version">v${GAME_CONFIG.version} · Installable &amp; offline-ready</div>
        </div>
      </div>

      <!-- Credits Screen -->
      <div id="screen-credits" class="screen overlay-screen hidden">
        <div class="panel compact-panel">
          <div class="studio-tag">INVICTUS GAME STUDIO</div>
          <h2>Credits</h2>
          <p class="credits-copy">
            <strong>INVICTUS — SHADOW SHIFT</strong><br />
            Original 3D Action-Platformer &amp; Spatial Puzzle Adventure<br /><br />
            <strong>Engine &amp; Rendering:</strong> Three.js (WebGL) with HDR bloom post-processing<br />
            <strong>Audio Synthesis:</strong> Original Procedural Web Audio Score &amp; SFX<br />
            <strong>Design &amp; Engineering:</strong> INVICTUS Studio<br />
            <strong>Version:</strong> ${GAME_CONFIG.version}
          </p>
          <button id="btn-credits-back" class="primary-btn" data-autofocus>Back</button>
        </div>
      </div>

      <!-- 3. Level Selection -->
      <div id="screen-levels" class="screen overlay-screen hidden">
        <div class="panel wide-panel">
          <div class="panel-header">
            <div>
              <div class="studio-tag">CAMPAIGN</div>
              <h2>The Ten Fractured Sanctums</h2>
            </div>
            <button id="btn-levels-back" class="ghost-btn">← Back</button>
          </div>
          <div id="levels-summary" class="levels-summary"></div>
          <div id="level-grid" class="level-grid"></div>
        </div>
      </div>

      <!-- 5. Pause Menu -->
      <div id="screen-pause" class="screen overlay-screen hidden">
        <div class="panel compact-panel">
          <div class="studio-tag">PAUSED</div>
          <h2 id="pause-level-title">Sanctum 1</h2>
          <div class="stack-actions">
            <button id="btn-resume" class="primary-btn" data-autofocus>Resume</button>
            <button id="btn-restart" class="secondary-btn">Restart Sanctum</button>
            <button id="btn-pause-settings" class="secondary-btn">Settings</button>
            <button id="btn-quit-levels" class="ghost-btn">Level Selection</button>
            <button id="btn-quit-menu" class="ghost-btn">Main Menu</button>
          </div>
        </div>
      </div>

      <!-- 6. Settings -->
      <div id="screen-settings" class="screen overlay-screen hidden">
        <div class="panel settings-panel">
          <div class="panel-header">
            <h2>Settings</h2>
            <button id="btn-settings-close" class="ghost-btn" data-autofocus>Done</button>
          </div>

          <div class="settings-list">
            <label class="setting-row">
              <span>Music Volume</span>
              <input type="range" id="set-music" min="0" max="1" step="0.05" />
            </label>
            <label class="setting-row">
              <span>Sound Volume</span>
              <input type="range" id="set-sfx" min="0" max="1" step="0.05" />
            </label>
            <label class="setting-row">
              <span>Mute All Audio</span>
              <input type="checkbox" id="set-muted" />
            </label>
            <label class="setting-row">
              <span>Graphics Quality</span>
              <select id="set-quality">
                <option value="low">Low (Battery Saver)</option>
                <option value="medium">Medium (Balanced)</option>
                <option value="high">High (Bloom + HD Shadows)</option>
              </select>
            </label>
            <label class="setting-row">
              <span>Camera Distance</span>
              <input type="range" id="set-cam-dist" min="6.5" max="14.5" step="0.5" />
            </label>
            <label class="setting-row">
              <span>Camera Sensitivity</span>
              <input type="range" id="set-cam-sens" min="0.4" max="2.0" step="0.1" />
            </label>
            <label class="setting-row">
              <span>Control Sensitivity</span>
              <input type="range" id="set-ctrl-sens" min="0.6" max="1.6" step="0.1" />
            </label>
            <label class="setting-row">
              <span>Left-Handed Touch Layout</span>
              <input type="checkbox" id="set-lefthanded" />
            </label>
            <label class="setting-row">
              <span>Haptic Vibration</span>
              <input type="checkbox" id="set-vibration" />
            </label>
            <label class="setting-row">
              <span>Large Prompt Text</span>
              <input type="checkbox" id="set-largetext" />
            </label>
            <label class="setting-row">
              <span>Reduced Motion</span>
              <input type="checkbox" id="set-reducedmotion" />
            </label>
          </div>

          <div class="settings-footer">
            <button id="btn-reset-save" class="danger-btn">Reset Campaign Progress</button>
          </div>
        </div>
      </div>

      <!-- 7. Level Completion -->
      <div id="screen-complete" class="screen overlay-screen hidden">
        <div class="panel compact-panel">
          <div class="studio-tag">SANCTUM CLEARED</div>
          <h2 id="complete-title">Awakening</h2>
          <p class="complete-quote" id="complete-quote"></p>

          <div class="grade-row">
            <div class="grade-badge" id="complete-grade">GOLD</div>
            <div class="new-best-badge hidden" id="complete-newbest">★ NEW BEST</div>
          </div>
          <p class="grade-hint" id="complete-hint"></p>

          <div class="complete-stats">
            <div><span>Crystals</span><strong id="complete-crystals">3 / 3</strong></div>
            <div><span>Time</span><strong id="complete-time">00:34</strong></div>
            <div><span>Par Time</span><strong id="complete-par">01:30</strong></div>
            <div><span>Best Time</span><strong id="complete-best">00:34</strong></div>
          </div>

          <div class="stack-actions">
            <button id="btn-next-level" class="primary-btn" data-autofocus>Next Sanctum →</button>
            <button id="btn-replay-level" class="secondary-btn">Replay</button>
            <button id="btn-complete-levels" class="ghost-btn">Level Selection</button>
          </div>
        </div>
      </div>

      <!-- 8. Game Over Screen -->
      <div id="screen-gameover" class="screen overlay-screen hidden">
        <div class="panel compact-panel">
          <div class="studio-tag danger-tag">WAYFINDER FALLEN</div>
          <h2>Shattered in the Rift</h2>
          <p class="complete-quote">The Meridian remembers your last safe anchor.</p>
          <div class="stack-actions">
            <button id="btn-gameover-retry" class="primary-btn" data-autofocus>Retry from Checkpoint</button>
            <button id="btn-gameover-restart" class="secondary-btn">Restart Sanctum</button>
            <button id="btn-gameover-menu" class="ghost-btn">Main Menu</button>
          </div>
        </div>
      </div>

      <!-- 9. Campaign Completion Screen -->
      <div id="screen-campaign-complete" class="screen overlay-screen hidden">
        <div class="panel title-panel">
          <div class="studio-tag">MERIDIAN CORE RESTORED</div>
          <h1 class="game-title">CAMPAIGN COMPLETE</h1>
          <p class="complete-quote">“The world was never one thing. It was always a choice.”</p>

          <div class="complete-stats complete-stats-3">
            <div><span>Total Crystals</span><strong id="campaign-crystals">0 / 0</strong></div>
            <div><span>Sanctums Cleared</span><strong id="campaign-sanctums">10 / 10</strong></div>
            <div><span>Gold Medals</span><strong id="campaign-gold">0 / 10</strong></div>
          </div>

          <div class="stack-actions">
            <button id="btn-campaign-levels" class="primary-btn" data-autofocus>Replay Any Sanctum</button>
            <button id="btn-campaign-credits" class="secondary-btn">View Credits</button>
            <button id="btn-campaign-menu" class="ghost-btn">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    this.el = {
      camDragZone: document.getElementById("camera-drag-zone"),
      dimWash: document.getElementById("dim-wash"),
      lowHealthVignette: document.getElementById("low-health-vignette"),
      hud: document.getElementById("hud"),
      hudLevelName: document.getElementById("hud-level-name"),
      hudHealth: document.getElementById("hud-health"),
      hudBestPill: document.getElementById("hud-best-pill"),
      hudBest: document.getElementById("hud-best"),
      dimPill: document.getElementById("dimension-pill"),
      dimIcon: document.getElementById("dim-icon"),
      dimText: document.getElementById("dim-text"),
      hudCrystals: document.getElementById("hud-crystals"),
      hudTimer: document.getElementById("hud-timer"),
      btnFullscreen: document.getElementById("btn-fullscreen"),
      btnTitleFullscreen: document.getElementById("btn-title-fullscreen"),
      bossBar: document.getElementById("boss-bar"),
      bossLabel: document.getElementById("boss-label"),
      bossFill: document.getElementById("boss-fill"),
      promptBanner: document.getElementById("prompt-banner"),
      levelIntro: document.getElementById("level-intro"),
      feedbackToast: document.getElementById("feedback-toast"),
      rejectFlash: document.getElementById("reject-flash"),
      touchControls: document.getElementById("touch-controls"),
      screenSplash: document.getElementById("screen-splash"),
      screenTitle: document.getElementById("screen-title"),
      screenCredits: document.getElementById("screen-credits"),
      screenLevels: document.getElementById("screen-levels"),
      screenPause: document.getElementById("screen-pause"),
      screenSettings: document.getElementById("screen-settings"),
      screenComplete: document.getElementById("screen-complete"),
      screenGameOver: document.getElementById("screen-gameover"),
      screenCampaignComplete: document.getElementById("screen-campaign-complete"),
      levelGrid: document.getElementById("level-grid"),
      levelsSummary: document.getElementById("levels-summary"),
      titleStats: document.getElementById("title-stats")
    };
  }

  _bindEvents() {
    this._on(document.getElementById("btn-skip-splash"), "click", () => {
      this.audio.playUIConfirm();
      this._finishSplash();
    });

    // Main Menu
    this._on(document.getElementById("btn-play"), "click", () => {
      this.audio.playUIConfirm();
      const target = Math.min(this.saveManager.data.unlockedLevel, CAMPAIGN_LEVELS.length);
      this.handlers.onStartLevel(target);
    });

    this._on(document.getElementById("btn-levels"), "click", () => {
      this.audio.playUIConfirm();
      this.showLevelSelect();
    });

    this._on(document.getElementById("btn-title-settings"), "click", () => {
      this.audio.playUIConfirm();
      this.showSettings("title");
    });

    this._on(document.getElementById("btn-credits"), "click", () => {
      this.audio.playUIConfirm();
      this.showCredits("title");
    });

    this._on(document.getElementById("btn-credits-back"), "click", () => {
      this.audio.playUICancel();
      if (this._creditsReturn === "campaign") {
        this._hideAllScreens();
        this.el.screenCampaignComplete.classList.remove("hidden");
      } else {
        this.showTitle();
      }
    });

    this._on(document.getElementById("btn-levels-back"), "click", () => {
      this.audio.playUICancel();
      this.showTitle();
    });

    // HUD & Pause
    this._on(document.getElementById("btn-pause"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onTogglePause();
    });

    this._on(document.getElementById("btn-retry-hud"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onRestartLevel();
    });

    this._on(document.getElementById("btn-resume"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onTogglePause();
    });

    this._on(document.getElementById("btn-restart"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onRestartLevel();
    });

    this._on(document.getElementById("btn-pause-settings"), "click", () => {
      this.audio.playUIConfirm();
      this.showSettings("pause");
    });

    this._on(document.getElementById("btn-quit-levels"), "click", () => {
      this.audio.playUICancel();
      this.handlers.onExitToMenu();
      this.showLevelSelect();
    });

    this._on(document.getElementById("btn-quit-menu"), "click", () => {
      this.audio.playUICancel();
      this.handlers.onExitToMenu();
      this.showTitle();
    });

    // Level Complete
    this._on(document.getElementById("btn-next-level"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onNextLevel();
    });

    this._on(document.getElementById("btn-replay-level"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onRestartLevel();
    });

    this._on(document.getElementById("btn-complete-levels"), "click", () => {
      this.audio.playUICancel();
      this.handlers.onExitToMenu();
      this.showLevelSelect();
    });

    // Game Over
    this._on(document.getElementById("btn-gameover-retry"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onRetryCheckpoint();
    });

    this._on(document.getElementById("btn-gameover-restart"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onRestartLevel();
    });

    this._on(document.getElementById("btn-gameover-menu"), "click", () => {
      this.audio.playUICancel();
      this.handlers.onExitToMenu();
      this.showTitle();
    });

    // Campaign Complete
    this._on(document.getElementById("btn-campaign-levels"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onExitToMenu();
      this.showLevelSelect();
    });

    this._on(document.getElementById("btn-campaign-credits"), "click", () => {
      this.audio.playUIConfirm();
      this.showCredits("campaign");
    });

    this._on(document.getElementById("btn-campaign-menu"), "click", () => {
      this.audio.playUIConfirm();
      this.handlers.onExitToMenu();
      this.showTitle();
    });

    // Settings
    this._on(document.getElementById("btn-settings-close"), "click", () => {
      this.audio.playUIConfirm();
      this.el.screenSettings.classList.add("hidden");
      if (this._settingsReturn === "pause") {
        this.el.screenPause.classList.remove("hidden");
        this._focusFirst(this.el.screenPause);
      } else {
        this.el.screenTitle.classList.remove("hidden");
        this._focusFirst(this.el.screenTitle);
      }
    });

    const syncSettings = () => {
      const updated = this.saveManager.updateSettings({
        music: parseFloat(document.getElementById("set-music").value),
        sfx: parseFloat(document.getElementById("set-sfx").value),
        muted: document.getElementById("set-muted").checked,
        quality: document.getElementById("set-quality").value,
        cameraDistance: parseFloat(document.getElementById("set-cam-dist").value),
        cameraSensitivity: parseFloat(document.getElementById("set-cam-sens").value),
        controlSensitivity: parseFloat(document.getElementById("set-ctrl-sens").value),
        leftHanded: document.getElementById("set-lefthanded").checked,
        vibration: document.getElementById("set-vibration").checked,
        largeText: document.getElementById("set-largetext").checked,
        reducedMotion: document.getElementById("set-reducedmotion").checked
      });
      this.applySettings(updated);
      this.handlers.onSettingsChanged(updated);
    };

    [
      "set-music",
      "set-sfx",
      "set-muted",
      "set-quality",
      "set-cam-dist",
      "set-cam-sens",
      "set-ctrl-sens",
      "set-lefthanded",
      "set-vibration",
      "set-largetext",
      "set-reducedmotion"
    ].forEach((id) => {
      this._on(document.getElementById(id), "change", syncSettings);
    });

    this._on(document.getElementById("btn-reset-save"), "click", () => {
      if (window.confirm("Reset all unlocked sanctums, crystals, and best times?")) {
        this.saveManager.resetProgress();
        this.audio.playUICancel();
        this._refreshTitleStats();
        this.showToast("Campaign progress reset", "info");
      }
    });

    // Delegated level-select activation (cards are re-rendered on each open)
    this._on(this.el.levelGrid, "click", (e) => {
      const card = e.target.closest?.(".level-card:not([disabled])");
      if (!card) return;
      this.audio.playUIConfirm();
      const id = Number(card.getAttribute("data-level"));
      this.handlers.onStartLevel(id);
    });

    // Multi-touch Virtual Joystick
    this._bindVirtualJoystick();

    // Touch action buttons
    this._bindHoldButton("touch-jump", (active) => this.input.setTouchJump(active));
    this._bindHoldButton("touch-run", (active) => this.input.setTouchRun(active));

    const shiftBtn = document.getElementById("touch-shift");
    const relShift = () => shiftBtn.classList.remove("is-pressed");
    this._on(shiftBtn, "pointerdown", (e) => {
      e.preventDefault();
      this.audio.unlock();
      shiftBtn.classList.add("is-pressed");
      this.input.triggerShift();
    });
    this._on(shiftBtn, "pointerup", relShift);
    this._on(shiftBtn, "pointercancel", relShift);
    this._on(shiftBtn, "pointerleave", relShift);
  }

  _on(target, event, handler, options) {
    if (!target) return;
    target.addEventListener(event, handler, options);
    this._cleanups.push(() => target.removeEventListener(event, handler, options));
  }

  _focusFirst(screenEl) {
    if (!screenEl) return;
    const target =
      screenEl.querySelector("[data-autofocus]") ||
      screenEl.querySelector("button:not([disabled])");
    if (target) {
      try {
        target.focus({ preventScroll: true });
      } catch {
        /* older browsers */
      }
    }
  }

  _bindVirtualJoystick() {
    const base = document.getElementById("joystick-base");
    const knob = document.getElementById("joystick-knob");
    let activePointerId = null;
    const maxRadius = 38;

    const updateFromEvent = (e) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.input.setJoystick(dx / maxRadius, dy / maxRadius);
    };

    this._on(base, "pointerdown", (e) => {
      e.preventDefault();
      this.audio.unlock();
      activePointerId = e.pointerId;
      base.setPointerCapture?.(e.pointerId);
      base.classList.add("is-active");
      updateFromEvent(e);
    });

    this._on(base, "pointermove", (e) => {
      if (e.pointerId !== activePointerId) return;
      updateFromEvent(e);
    });

    const endJoy = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      base.classList.remove("is-active");
      knob.style.transform = "translate(0px, 0px)";
      this.input.setJoystick(0, 0);
    };

    this._on(base, "pointerup", endJoy);
    this._on(base, "pointercancel", endJoy);
  }

  _bindCameraDrag() {
    const zone = this.el.camDragZone;
    const state = { pointerId: null, lastX: 0, lastY: 0 };

    const onDown = (e) => {
      if (state.pointerId !== null) return;
      state.pointerId = e.pointerId;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      zone.classList.add("is-dragging");
    };

    const onMove = (e) => {
      if (e.pointerId !== state.pointerId) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      this.input.addCameraDelta(dx, dy);
    };

    const onEnd = (e) => {
      if (e.pointerId === state.pointerId) {
        state.pointerId = null;
        zone.classList.remove("is-dragging");
      }
    };

    this._on(zone, "pointerdown", onDown);
    this._on(window, "pointermove", onMove);
    this._on(window, "pointerup", onEnd);
    this._on(window, "pointercancel", onEnd);
  }

  _bindHoldButton(elementId, setter) {
    const btn = document.getElementById(elementId);
    const press = (e) => {
      e.preventDefault();
      this.audio.unlock();
      btn.classList.add("is-pressed");
      setter(true);
    };
    const release = (e) => {
      e.preventDefault();
      btn.classList.remove("is-pressed");
      setter(false);
    };
    this._on(btn, "pointerdown", press);
    this._on(btn, "pointerup", release);
    this._on(btn, "pointercancel", release);
    this._on(btn, "pointerleave", release);
  }

  _initTouchDetection() {
    // Reveal the touch overlay when a touch-capable device is actually used
    // (covers hybrid laptops whose primary pointer is a mouse).
    const onPointerDown = (e) => {
      if (e.pointerType === "touch") {
        this.root.classList.add("using-touch");
      }
    };
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
    this._cleanups.push(() =>
      window.removeEventListener("pointerdown", onPointerDown, { capture: true })
    );

    if (typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(pointer: coarse)");
      if (mq.matches) this.root.classList.add("using-touch");
    }
  }

  _initFullscreen() {
    const docEl = document.documentElement;
    const request =
      docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    const btns = [this.el.btnFullscreen, this.el.btnTitleFullscreen].filter(Boolean);

    if (!request || !exit) {
      btns.forEach((b) => b.classList.add("hidden"));
      return;
    }

    const isActive = () =>
      Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);

    const sync = () => {
      const active = isActive();
      btns.forEach((b) => {
        b.setAttribute("aria-pressed", String(active));
        if (b.dataset.fsStyle === "label") {
          b.textContent = active ? "Exit Fullscreen" : "Fullscreen";
        } else {
          b.textContent = active ? "⤢" : "⛶";
          b.title = active ? "Exit Fullscreen" : "Fullscreen";
          b.setAttribute("aria-label", active ? "Exit Fullscreen" : "Enter Fullscreen");
        }
      });
    };

    const toggle = () => {
      try {
        if (isActive()) {
          const res = exit.call(document);
          if (res && res.catch) res.catch(() => {});
        } else {
          const res = request.call(docEl);
          if (res && res.catch) res.catch(() => {});
        }
      } catch {
        /* Fullscreen blocked (e.g. iframe permissions) */
      }
    };

    btns.forEach((b) =>
      this._on(b, "click", () => {
        this.audio.playUIConfirm();
        toggle();
      })
    );
    this._on(document, "fullscreenchange", sync);
    this._on(document, "webkitfullscreenchange", sync);
    sync();
  }

  applySettings(settings) {
    document.getElementById("set-music").value = settings.music;
    document.getElementById("set-sfx").value = settings.sfx;
    document.getElementById("set-muted").checked = settings.muted;
    document.getElementById("set-quality").value = settings.quality;
    document.getElementById("set-cam-dist").value = settings.cameraDistance ?? 10.2;
    document.getElementById("set-cam-sens").value = settings.cameraSensitivity ?? 1.0;
    document.getElementById("set-ctrl-sens").value = settings.controlSensitivity ?? 1.0;
    document.getElementById("set-lefthanded").checked = settings.leftHanded;
    document.getElementById("set-vibration").checked = settings.vibration;
    document.getElementById("set-largetext").checked = settings.largeText;
    document.getElementById("set-reducedmotion").checked = settings.reducedMotion;

    this.el.touchControls.classList.toggle("is-lefthanded", Boolean(settings.leftHanded));
    this.root.classList.toggle("large-text", Boolean(settings.largeText));
    this.root.classList.toggle("reduced-motion", Boolean(settings.reducedMotion));
  }

  _hideAllScreens() {
    this.el.screenSplash.classList.add("hidden");
    this.el.screenTitle.classList.add("hidden");
    this.el.screenCredits.classList.add("hidden");
    this.el.screenLevels.classList.add("hidden");
    this.el.screenPause.classList.add("hidden");
    this.el.screenSettings.classList.add("hidden");
    this.el.screenComplete.classList.add("hidden");
    this.el.screenGameOver.classList.add("hidden");
    this.el.screenCampaignComplete.classList.add("hidden");
  }

  playSplash(onDone) {
    this._onSplashDone = onDone;
    this._hideAllScreens();
    this.setGameplayVisible(false);
    this.el.screenSplash.classList.remove("hidden");

    const line = document.getElementById("intro-line");
    const core = document.getElementById("intro-core");
    const narrator = document.getElementById("intro-narrator");
    const titleBlock = document.getElementById("intro-title-block");

    line.className = "intro-line";
    core.className = "intro-core";
    titleBlock.classList.add("hidden");
    narrator.textContent = "";

    const steps = [
      { delay: 200, fn: () => line.classList.add("is-visible") },
      { delay: 900, fn: () => { narrator.textContent = "“Once, the world had only one shape.”"; } },
      { delay: 2300, fn: () => { line.classList.add("is-split"); core.classList.add("is-visible"); } },
      { delay: 3400, fn: () => { narrator.textContent = "“Now every path has another truth.”"; } },
      { delay: 5000, fn: () => { narrator.textContent = ""; titleBlock.classList.remove("hidden"); } },
      { delay: 7400, fn: () => this._finishSplash() }
    ];
    this._splashTimers = steps.map((s) => window.setTimeout(s.fn, s.delay));
  }

  _finishSplash() {
    if (this._splashTimers) {
      this._splashTimers.forEach((t) => clearTimeout(t));
      this._splashTimers = null;
    }
    this.el.screenSplash.classList.add("hidden");
    if (this._onSplashDone) {
      const cb = this._onSplashDone;
      this._onSplashDone = null;
      cb();
    }
  }

  _refreshTitleStats() {
    const totalCrystals = CAMPAIGN_LEVELS.reduce((s, l) => s + (l.crystals?.length || 0), 0);
    const stats = this.saveManager.getCampaignStats(totalCrystals);
    this.el.titleStats.innerHTML = `
      <span>Sanctums Cleared: <strong>${stats.cleared} / ${CAMPAIGN_LEVELS.length}</strong></span>
      <span>Gold Medals: <strong>${stats.goldMedals} / ${CAMPAIGN_LEVELS.length}</strong></span>
      <span>Crystals: <strong>${stats.crystals} / ${totalCrystals}</strong></span>
    `;
  }

  showTitle() {
    this._hideAllScreens();
    this.setGameplayVisible(false);
    this._refreshTitleStats();
    this.el.screenTitle.classList.remove("hidden");
    this._focusFirst(this.el.screenTitle);
  }

  showCredits(returnTo = "title") {
    this._creditsReturn = returnTo;
    this._hideAllScreens();
    this.el.screenCredits.classList.remove("hidden");
    this._focusFirst(this.el.screenCredits);
  }

  showLevelSelect() {
    this._hideAllScreens();
    this.setGameplayVisible(false);
    const unlocked = this.saveManager.data.unlockedLevel;
    const totalCrystals = CAMPAIGN_LEVELS.reduce((s, l) => s + (l.crystals?.length || 0), 0);
    const stats = this.saveManager.getCampaignStats(totalCrystals);
    this.el.levelsSummary.innerHTML = `
      <span><strong>${stats.cleared}/${stats.totalLevels}</strong> cleared</span>
      <span><strong>${stats.goldMedals}</strong> gold</span>
      <span><strong>${stats.crystals}/${totalCrystals}</strong> crystals</span>
    `;

    this.el.levelGrid.innerHTML = CAMPAIGN_LEVELS.map((lvl) => {
      const isUnlocked = lvl.id <= unlocked;
      const rec = this.saveManager.getLevelRecord(lvl.id);
      const grade = formatGradeLabel(rec ? rec.grade : null);
      const crystals = rec ? `${rec.crystals}/${rec.totalCrystals}` : `0/${lvl.crystals?.length || 0}`;
      const timeTxt = rec ? formatTime(rec.timeSeconds, { showMillis: true }) : "--:--";
      return `
        <button class="level-card ${isUnlocked ? "" : "is-locked"} ${rec ? "is-cleared" : ""}" data-level="${lvl.id}" ${isUnlocked ? "" : "disabled"}>
          <div class="level-card-top">
            <span class="level-num">${String(lvl.id).padStart(2, "0")}</span>
            <span class="level-grade grade-${rec ? rec.grade : "none"}">${isUnlocked ? grade : "LOCKED"}</span>
          </div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-sub">${lvl.subtitle}</div>
          <div class="level-card-foot"><span>✦ ${crystals}</span><span>⏱ ${timeTxt}</span></div>
        </button>
      `;
    }).join("");

    this.el.screenLevels.classList.remove("hidden");
    this._focusFirst(this.el.screenLevels);
  }

  showPause(levelMeta) {
    this._hideAllScreens();
    document.getElementById("pause-level-title").textContent = `${levelMeta.id} · ${levelMeta.name}`;
    this.el.screenPause.classList.remove("hidden");
    this._focusFirst(this.el.screenPause);
  }

  hideOverlays() {
    this._hideAllScreens();
  }

  showSettings(returnTo = "title") {
    this._settingsReturn = returnTo;
    this._hideAllScreens();
    this.el.screenSettings.classList.remove("hidden");
    this._focusFirst(this.el.screenSettings);
  }

  showLevelComplete({
    levelMeta,
    grade,
    crystals,
    totalCrystals,
    timeSeconds,
    parTime = 90,
    bestTime = timeSeconds,
    isNewBest = false,
    gradeHint = ""
  }) {
    this._hideAllScreens();
    document.getElementById("complete-title").textContent = levelMeta.name;
    document.getElementById("complete-quote").textContent = `“${levelMeta.completionLine}”`;

    const badge = document.getElementById("complete-grade");
    badge.textContent = formatGradeLabel(grade);
    badge.className = `grade-badge grade-${grade}`;

    const newBest = document.getElementById("complete-newbest");
    newBest.classList.toggle("hidden", !isNewBest);
    document.getElementById("complete-hint").textContent = gradeHint;

    document.getElementById("complete-crystals").textContent = `${crystals} / ${totalCrystals}`;
    document.getElementById("complete-time").textContent = formatTime(timeSeconds, { showMillis: true });
    document.getElementById("complete-par").textContent = formatTime(parTime);
    document.getElementById("complete-best").textContent = formatTime(bestTime, { showMillis: true });
    this.el.screenComplete.classList.remove("hidden");
    this._focusFirst(this.el.screenComplete);
  }

  showGameOver() {
    this._hideAllScreens();
    this.el.screenGameOver.classList.remove("hidden");
    this._focusFirst(this.el.screenGameOver);
  }

  showCampaignComplete() {
    this._hideAllScreens();
    const totalCrystals = CAMPAIGN_LEVELS.reduce((s, l) => s + (l.crystals?.length || 0), 0);
    const stats = this.saveManager.getCampaignStats(totalCrystals);
    document.getElementById("campaign-crystals").textContent =
      `${stats.crystals} / ${totalCrystals}`;
    document.getElementById("campaign-sanctums").textContent =
      `${stats.cleared} / ${CAMPAIGN_LEVELS.length}`;
    const goldEl = document.getElementById("campaign-gold");
    if (goldEl) goldEl.textContent = `${stats.goldMedals} / ${CAMPAIGN_LEVELS.length}`;
    this.el.screenCampaignComplete.classList.remove("hidden");
    this._focusFirst(this.el.screenCampaignComplete);
  }

  setGameplayVisible(visible) {
    this.el.camDragZone.classList.toggle("hidden", !visible);
    this.el.hud.classList.toggle("hidden", !visible);
    this.el.touchControls.classList.toggle("hidden", !visible);
    if (!visible) {
      this.el.promptBanner.classList.add("hidden");
      this.el.bossBar.classList.add("hidden");
      this.el.levelIntro.classList.add("hidden");
      this.el.lowHealthVignette.classList.remove("is-active");
      if (this._levelIntroTimer) {
        clearTimeout(this._levelIntroTimer);
        this._levelIntroTimer = null;
      }
    }
  }

  /** Show the animated level title card for a few seconds at level start. */
  playLevelIntro(levelMeta, bestTime = null) {
    if (this._levelIntroTimer) clearTimeout(this._levelIntroTimer);
    const el = this.el.levelIntro;
    const dimLabel = levelMeta.initialDimension === Dimension.SHADOW ? "SHADOW REALM" : "LIGHT REALM";
    document.getElementById("level-intro-tag").textContent =
      `SANCTUM ${String(levelMeta.id).padStart(2, "0")} · ${dimLabel}`;
    document.getElementById("level-intro-name").textContent = levelMeta.name;
    document.getElementById("level-intro-obj").textContent = levelMeta.objective
      ? `Objective: ${levelMeta.objective}`
      : "";
    const parTxt = `Par ${formatTime(levelMeta.parTime || 90)}`;
    const bestTxt = bestTime !== null && bestTime !== undefined
      ? ` · Best ${formatTime(bestTime, { showMillis: true })}`
      : "";
    document.getElementById("level-intro-meta").textContent = parTxt + bestTxt;
    el.classList.remove("hidden");
    el.classList.remove("is-playing");
    void el.offsetWidth;
    el.classList.add("is-playing");
    this._levelIntroTimer = window.setTimeout(() => {
      el.classList.add("hidden");
      this._levelIntroTimer = null;
    }, 3100);
  }

  setLevelInfo(levelMeta, totalCrystals, health, maxHealth) {
    this.el.hudLevelName.textContent = `${levelMeta.id} · ${levelMeta.name}`;
    this.updateCrystals(0, totalCrystals);
    this.updateHealth(health, maxHealth);
    this.updateTimer(0);
    this.updateBoss(null);
    this.setPrompt(null);
  }

  setBestTime(bestTime) {
    if (bestTime === null || bestTime === undefined) {
      this.el.hudBestPill.classList.add("hidden");
      this.el.hudBest.textContent = "--:--";
      return;
    }
    this.el.hudBest.textContent = formatTime(bestTime, { showMillis: true });
    this.el.hudBestPill.classList.remove("hidden");
  }

  updateHealth(health, maxHealth) {
    const filled = "♥".repeat(Math.max(0, health));
    const empty = "♡".repeat(Math.max(0, maxHealth - health));
    const nextText = filled + empty;
    const changed = this._lastHealth !== null && this.el.hudHealth.textContent !== nextText;
    this._lastHealth = health;
    this.el.hudHealth.textContent = nextText;
    this.el.hudHealth.setAttribute("aria-label", `Health ${health} of ${maxHealth}`);
    if (changed) {
      this.el.hudHealth.classList.remove("is-bump");
      void this.el.hudHealth.offsetWidth;
      this.el.hudHealth.classList.add("is-bump");
    }
  }

  setLowHealth(isLow) {
    this.el.lowHealthVignette.classList.toggle("is-active", Boolean(isLow));
  }

  updateBoss(boss) {
    if (!boss || boss.defeated) {
      this.el.bossBar.classList.add("hidden");
      return;
    }
    this.el.bossBar.classList.remove("hidden");
    this.el.bossLabel.textContent = boss.isBoss ? "FINAL GUARDIAN — SHADOW CORE" : "SANCTUM GUARDIAN";
    this.el.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  }

  setDimension(dimension) {
    const isLight = dimension === Dimension.LIGHT;
    this.el.dimPill.classList.toggle("is-light", isLight);
    this.el.dimPill.classList.toggle("is-shadow", !isLight);
    this.el.dimIcon.textContent = isLight ? "◆" : "☾";
    this.el.dimText.textContent = isLight ? "LIGHT" : "SHADOW";
  }

  /** Brief full-screen color wash when shifting between dimensions. */
  flashDimension(dimension) {
    const wash = this.el.dimWash;
    wash.classList.remove("is-light", "is-shadow", "is-active");
    void wash.offsetWidth;
    wash.classList.add(dimension === Dimension.LIGHT ? "is-light" : "is-shadow");
    wash.classList.add("is-active");
  }

  updateCrystals(collected, total) {
    const pill = this.el.hudCrystals.parentElement;
    const next = `${collected} / ${total}`;
    const bumped = pill && pill.dataset.value && pill.dataset.value !== next;
    this.el.hudCrystals.textContent = next;
    if (pill) {
      pill.dataset.value = next;
      if (bumped && collected > 0) {
        pill.classList.remove("is-bump");
        void pill.offsetWidth;
        pill.classList.add("is-bump");
      }
    }
  }

  updateTimer(seconds) {
    this.el.hudTimer.textContent = formatTime(seconds);
  }

  setPrompt(text) {
    if (!text) {
      this.el.promptBanner.classList.add("hidden");
      return;
    }
    if (this.el.promptBanner.textContent !== text) {
      this.el.promptBanner.textContent = text;
    }
    this.el.promptBanner.classList.remove("hidden");
  }

  showToast(text, tone = "info") {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.el.feedbackToast.textContent = text;
    this.el.feedbackToast.className = `feedback-toast tone-${tone}`;
    this._toastTimer = window.setTimeout(() => {
      this.el.feedbackToast.classList.add("hidden");
    }, 1850);
  }

  flashReject() {
    this.el.rejectFlash.classList.remove("is-active");
    void this.el.rejectFlash.offsetWidth;
    this.el.rejectFlash.classList.add("is-active");
  }

  _formatTime(sec, options) {
    return formatTime(sec, options);
  }

  dispose() {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    if (this._levelIntroTimer) clearTimeout(this._levelIntroTimer);
    if (this._splashTimers) this._splashTimers.forEach((t) => clearTimeout(t));
    this._cleanups.forEach((fn) => fn());
    this._cleanups = [];
  }
}
