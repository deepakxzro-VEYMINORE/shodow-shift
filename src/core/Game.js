import { Dimension, GAME_CONFIG } from "../config/gameConfig.js";
import { CAMPAIGN_LEVELS } from "../levels/campaign.js";
import { computeGrade, GRADE_HINTS } from "./Scoring.js";
import { SaveManager } from "./SaveManager.js";
import { AudioManager } from "./AudioManager.js";
import { InputManager } from "./InputManager.js";
import { SceneManager } from "./SceneManager.js";
import { DimensionManager } from "../world/DimensionManager.js";
import { loadLevel } from "../world/LevelLoader.js";
import { PlayerController } from "../player/PlayerController.js";
import { PlayerView } from "../player/PlayerView.js";
import { VFXSystem } from "../systems/VFXSystem.js";
import { UIManager } from "../systems/UIManager.js";

export class Game {
  constructor(canvasContainer, uiRoot) {
    this.saveManager = new SaveManager({ totalLevels: CAMPAIGN_LEVELS.length });
    const settings = this.saveManager.getSettings();

    this.audio = new AudioManager(settings);
    this.input = new InputManager();
    this.sceneManager = new SceneManager(canvasContainer, settings);
    this.dimensionManager = new DimensionManager();
    this.player = new PlayerController();
    this.playerView = new PlayerView(this.sceneManager.scene);

    this.mode = "splash"; // "splash" | "menu" | "playing" | "paused" | "gameover" | "complete"
    this.currentLevelId = 1;
    this.levelRuntime = null;
    this.vfx = null;

    this.elapsed = 0;
    this.levelTime = 0;
    this._accumulator = 0;
    this._hitStopTimer = 0;
    this._lastFrame = performance.now();
    this._rafId = null;

    this.ui = new UIManager(uiRoot, {
      saveManager: this.saveManager,
      audioManager: this.audio,
      inputManager: this.input,
      handlers: {
        onStartLevel: (id) => this.startLevel(id),
        onRestartLevel: () => this.startLevel(this.currentLevelId),
        onRetryCheckpoint: () => this._retryFromCheckpoint(),
        onNextLevel: () => {
          const next = Math.min(CAMPAIGN_LEVELS.length, this.currentLevelId + 1);
          this.startLevel(next);
        },
        onTogglePause: () => this.togglePause(),
        onExitToMenu: () => this.exitToMenu(),
        onSettingsChanged: (newSettings) => {
          this.audio.applySettings(newSettings);
          this.sceneManager.applySettings(newSettings);
        }
      }
    });

    this._loadLevelScene(1);

    this.mode = "splash";
    this.ui.playSplash(() => {
      this.mode = "menu";
      this.ui.showTitle();
    });

    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    document.addEventListener("visibilitychange", this._onVisibilityChange);

    this._loop = this._loop.bind(this);
    this._rafId = requestAnimationFrame(this._loop);
  }

  _onVisibilityChange() {
    if (document.hidden && this.mode === "playing") {
      this.togglePause(true);
    }
  }

  _loadLevelScene(levelId) {
    const def = CAMPAIGN_LEVELS.find((l) => l.id === levelId) || CAMPAIGN_LEVELS[0];
    this.currentLevelId = def.id;

    this.sceneManager.clearWorld();
    this.vfx = new VFXSystem(this.sceneManager.worldGroup);
    this.levelRuntime = loadLevel(def, this.sceneManager.worldGroup);

    this.dimensionManager = new DimensionManager({
      initial: this.levelRuntime.initialDimension,
      entities: this.levelRuntime.entities,
      onChanged: ({ current }) => this._onDimensionChanged(current),
      onRejected: ({ reason, entity }) => this._onDimensionRejected(reason, entity)
    });

    this.dimensionManager.applyState();
    this.sceneManager.setDimension(this.dimensionManager.active, true);
    this.playerView.setDimension(this.dimensionManager.active);
    this.ui.setDimension(this.dimensionManager.active);

    this.player.spawnAt(def.spawn, true);
    this.sceneManager.snapCameraTo(this.player);

    this.levelTime = 0;
    this.ui.setLevelInfo(
      def,
      this.levelRuntime.collectibles.total,
      this.player.health,
      this.player.maxHealth
    );
    this.ui.setBestTime(this.saveManager.getBestTime(def.id));
    this.ui.setLowHealth(false);
  }

  startLevel(levelId) {
    this.audio.unlock();
    this.audio.setPaused(false);
    this._loadLevelScene(levelId);
    this.mode = "playing";
    this._accumulator = 0;
    this._hitStopTimer = 0;
    this.ui.hideOverlays();
    this.ui.setGameplayVisible(true);
    this.audio.setDimension(this.dimensionManager.active);
    this.ui.playLevelIntro(this.levelRuntime.meta, this.saveManager.getBestTime(this.currentLevelId));
  }

  _retryFromCheckpoint() {
    this.audio.unlock();
    this.audio.setPaused(false);
    this.mode = "playing";
    this.ui.hideOverlays();
    this.ui.setGameplayVisible(true);
    this._respawnPlayer(true);
  }

  exitToMenu() {
    this.mode = "menu";
    this.audio.setPaused(false);
    this.ui.setGameplayVisible(false);
  }

  togglePause(forcePause = false) {
    if (this.mode === "playing") {
      this.mode = "paused";
      this.audio.setPaused(true);
      this.ui.showPause(this.levelRuntime.meta);
    } else if (this.mode === "paused" && !forcePause) {
      this.mode = "playing";
      this.audio.setPaused(false);
      this.ui.hideOverlays();
    }
  }

  _vibrate(pattern) {
    const settings = this.saveManager.getSettings();
    if (settings.vibration && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Unsupported on desktop browsers
      }
    }
  }

  /** Brief freeze-frame on impactful hits; skipped when reduced motion is enabled. */
  _hitStop(seconds) {
    if (!seconds || this.saveManager.getSettings().reducedMotion) return;
    this._hitStopTimer = Math.max(this._hitStopTimer, seconds);
  }

  _refreshLowHealth() {
    this.ui.setLowHealth(this.player.health <= 1 && !this.player.dead);
  }

  _onDimensionChanged(current) {
    this.player.state.triggerShift();
    this.sceneManager.setDimension(current, false);
    this.playerView.setDimension(current);
    this.ui.setDimension(current);
    this.ui.flashDimension(current);
    this.audio.setDimension(current);
    this.audio.playShift(current);
    this._vibrate(18);

    const color =
      current === Dimension.LIGHT
        ? GAME_CONFIG.colors.light.main
        : GAME_CONFIG.colors.shadow.main;

    if (!this.saveManager.getSettings().reducedMotion) {
      this.sceneManager.cameraController.addFovPulse(GAME_CONFIG.camera.shiftFovPulse);
      this.vfx.emitRing(this.player.x, this.player.y + 0.8, this.player.z, color, 6.4, 0.38);
      this.vfx.emitBurst(this.player.x, this.player.y + 0.8, this.player.z, color, 16, 3.2);
      this.sceneManager.triggerShake(0.06, 0.12);
    }
  }

  _onDimensionRejected(reason, entity) {
    this.audio.playShiftRejected();
    this.ui.flashReject();
    this._vibrate([25, 35, 25]);
    if (entity && entity.triggerRejectPulse) {
      entity.triggerRejectPulse();
    }
    const msg =
      reason === "UNSAFE_SUPPORT"
        ? "Unsafe Shift: ground beneath you only exists here!"
        : "Blocked Shift: solid stone occupies that spot in the other world!";
    this.ui.showToast(msg, "warn");
  }

  _respawnPlayer(restoreFullHealth = false) {
    const pt = this.levelRuntime.checkpoints.getRespawnPoint();
    if (pt.dimension && pt.dimension !== this.dimensionManager.active) {
      this.dimensionManager.reset(pt.dimension);
      this.sceneManager.setDimension(pt.dimension, false);
      this.playerView.setDimension(pt.dimension);
      this.ui.setDimension(pt.dimension);
      this.audio.setDimension(pt.dimension);
    }
    this.player.spawnAt(pt, restoreFullHealth);
    this.ui.updateHealth(this.player.health, this.player.maxHealth);
    this._refreshLowHealth();
    this.vfx.emitBurst(pt.x, pt.y + 0.6, pt.z ?? 0, GAME_CONFIG.colors.switchActive, 12, 2.6);
  }

  _triggerGameOver() {
    this.mode = "gameover";
    this.audio.playPlayerDefeat();
    this.audio.setPaused(true);
    this.ui.showGameOver();
  }

  _completeLevel() {
    this.mode = "complete";
    this.player.locked = true;
    this.player.state.triggerVictory();
    this.audio.playPortalActivate();
    this.audio.playLevelComplete();

    const collected = this.levelRuntime.collectibles.collectedCount;
    const total = this.levelRuntime.collectibles.total;
    const par = this.levelRuntime.meta.parTime || 90;

    const grade = computeGrade({
      crystals: collected,
      totalCrystals: total,
      timeSeconds: this.levelTime,
      parTime: par
    });

    const result = this.saveManager.recordLevelComplete(this.currentLevelId, {
      grade,
      crystals: collected,
      totalCrystals: total,
      timeSeconds: this.levelTime
    });

    const summary = {
      levelMeta: this.levelRuntime.meta,
      grade,
      crystals: collected,
      totalCrystals: total,
      timeSeconds: this.levelTime,
      parTime: par,
      bestTime: result.record.timeSeconds,
      isNewBest: result.isNewBestGrade || result.isNewBestTime,
      isNewRecord: result.isFirstClear,
      previousBest: result.previousBest,
      gradeHint: GRADE_HINTS[grade]
    };

    if (this.currentLevelId === CAMPAIGN_LEVELS.length) {
      this.ui.showCampaignComplete(summary);
    } else {
      this.ui.showLevelComplete(summary);
    }
  }

  _stepSimulation(dt) {
    const settings = this.saveManager.getSettings();
    const input = this.input.sample(settings.controlSensitivity ?? 1.0);

    if (input.pause && (this.mode === "playing" || this.mode === "paused")) {
      this.togglePause();
      return null;
    }

    if (this.mode !== "playing") {
      return input;
    }

    if (input.retry) {
      this.startLevel(this.currentLevelId);
      return input;
    }

    this.elapsed += dt;
    this.levelTime += dt;
    this.ui.updateTimer(this.levelTime);

    for (const ent of this.levelRuntime.entities) {
      ent.update(dt, this.elapsed, this.dimensionManager.active);
    }

    if (input.shift && !this.player.dead) {
      this.dimensionManager.toggle(this.player);
    }

    const solids = this.dimensionManager.getActiveSolids();
    const basis = this.sceneManager.cameraController.getBasisXZ();

    const { fellOut, respawnReady } = this.player.step(dt, input, solids, basis, {
      onJump: (isDouble) => {
        this.audio.playJump(isDouble);
        if (isDouble) {
          this.player.state.triggerDoubleJump();
          const ringColor =
            this.dimensionManager.active === Dimension.LIGHT
              ? GAME_CONFIG.colors.light.main
              : GAME_CONFIG.colors.shadow.main;
          this.vfx.emitRing(this.player.x, this.player.y + 0.8, this.player.z, ringColor, 2.4, 0.26);
        }
      },
      onLand: () => {
        this.audio.playLand();
        const c =
          this.dimensionManager.active === Dimension.LIGHT
            ? GAME_CONFIG.colors.light.main
            : GAME_CONFIG.colors.shadow.main;
        this.vfx.emitBurst(this.player.x, this.player.y + 0.05, this.player.z, c, 6, 1.6);
      },
      onStep: (running) => this.audio.playFootstep(running)
    });

    // Notify falling platforms when stood upon
    if (this.player.grounded && this.player.groundEntity?.notifyPlayerStanding) {
      this.player.groundEntity.notifyPlayerStanding();
    }

    if (fellOut && !this.player.dead) {
      const { defeated } = this.player.takeDamage(1);
      this.ui.updateHealth(this.player.health, this.player.maxHealth);
      this._refreshLowHealth();
      this.audio.playHurt();
      this._hitStop(GAME_CONFIG.hitStop.hurt);
      if (defeated) {
        this._triggerGameOver();
        return input;
      }
      this.player.kill();
      this.ui.showToast("Returning to checkpoint...", "info");
    }

    if (respawnReady && this.mode === "playing") {
      this._respawnPlayer(false);
    }

    if (!this.player.dead) {
      // Collectibles
      this.levelRuntime.collectibles.update(
        this.elapsed,
        this.player,
        this.dimensionManager.active,
        (c) => {
          this.audio.playCrystal();
          this.ui.updateCrystals(
            this.levelRuntime.collectibles.collectedCount,
            this.levelRuntime.collectibles.total
          );
          this.vfx.emitBurst(c.x, c.y, c.z, c.hidden ? 0xff9f1c : 0xffe066, 15, 3.2);
          if (c.hidden) {
            this.ui.showToast("Hidden Relic discovered!", "good");
          }
        }
      );

      // Energy switches
      this.levelRuntime.switches.update(
        this.elapsed,
        this.player,
        this.dimensionManager.active,
        this.levelRuntime.entities,
        (sw) => {
          this.audio.playSwitch();
          this.dimensionManager.applyState();
          this.vfx.emitRing(sw.x, sw.y + 0.5, sw.z, GAME_CONFIG.colors.switchActive, 5.2, 0.4);
          this.ui.showToast("Ancient mechanism activated!", "good");
        }
      );

      // Checkpoints
      this.levelRuntime.checkpoints.update(
        dt,
        this.elapsed,
        this.player,
        this.dimensionManager.active,
        (cp) => {
          this.audio.playCheckpoint();
          this.vfx.emitBurst(cp.x, cp.y + 1.2, cp.z, GAME_CONFIG.colors.switchActive, 14, 3.2);
          this.ui.showToast("Checkpoint saved", "good");
        }
      );

      // Hazards
      this.levelRuntime.hazards.update(
        this.elapsed,
        this.player,
        this.dimensionManager.active,
        () => this.audio.playHazardWarn(),
        () => {
          const { damaged, defeated } = this.player.takeDamage(1, -this.player.vx * 0.5, -this.player.vz * 0.5);
          if (!damaged) return;
          this.audio.playHurt();
          this.ui.updateHealth(this.player.health, this.player.maxHealth);
          this._refreshLowHealth();
          this.ui.flashReject();
          this.sceneManager.triggerShake(0.16, 0.24);
          this._hitStop(GAME_CONFIG.hitStop.hurt);
          this._vibrate([40, 30, 40]);
          this.vfx.emitBurst(
            this.player.x,
            this.player.y + 0.8,
            this.player.z,
            GAME_CONFIG.colors.danger,
            16,
            3.5
          );
          if (defeated) {
            this._triggerGameOver();
          }
        }
      );
      if (this.mode !== "playing") return input;

      // Enemies & Boss
      this.levelRuntime.enemies.update(
        dt,
        this.elapsed,
        this.player,
        this.dimensionManager.active,
        {
          onDetect: () => this.audio.playEnemyDetect(),
          onAttack: () => this.audio.playEnemyAttack(),
          onEnemyDamaged: (e) => {
            this.audio.playStomp();
            this.sceneManager.triggerShake(0.1, 0.18);
            this._hitStop(GAME_CONFIG.hitStop.stomp);
            this.vfx.emitBurst(e.x, e.y + 1.0, e.z, 0xff9f1c, 14, 3.4);
            this.ui.showToast(
              e.isBoss ? `Final Guardian staggered! (${e.hp} HP left)` : "Guardian staggered!",
              "info"
            );
          },
          onDefeat: (e) => {
            this.audio.playStomp();
            this.audio.playEnemyDefeat();
            this.sceneManager.triggerShake(0.14, 0.22);
            this._hitStop(GAME_CONFIG.hitStop.enemyDefeat);
            this.vfx.emitRing(e.x, e.y + 0.8, e.z, GAME_CONFIG.colors.switchActive, 6.0, 0.45);
            this.vfx.emitBurst(e.x, e.y + 1.0, e.z, 0xb77bff, 22, 4.2);
            if (e.isBoss) {
              this.ui.showToast("Final Guardian defeated! Portal unlocked!", "good");
            }
          },
          onHitPlayer: (_e, kx, kz) => {
            const { damaged, defeated } = this.player.takeDamage(1, kx, kz);
            if (!damaged) return;
            this.audio.playHurt();
            this.ui.updateHealth(this.player.health, this.player.maxHealth);
            this._refreshLowHealth();
            this.ui.flashReject();
            this.sceneManager.triggerShake(0.16, 0.24);
            this._hitStop(GAME_CONFIG.hitStop.hurt);
            this._vibrate([45, 30, 45]);
            if (defeated) {
              this._triggerGameOver();
            }
          }
        }
      );
      if (this.mode !== "playing") return input;

      const boss = this.levelRuntime.enemies.getActiveBoss();
      this.ui.updateBoss(boss);

      // Unlock conditions on Exit Portal (Crystal Energy & Final Guardian)
      const portal = this.levelRuntime.portal;
      const crystalsOk =
        !portal.requiresAllCrystals ||
        this.levelRuntime.collectibles.collectedCount >= this.levelRuntime.collectibles.total;
      const bossOk =
        !portal.requiresBossDefeated || this.levelRuntime.enemies.hasBossDefeated();
      portal.setUnlocked(crystalsOk && bossOk, () => {
        this.audio.playPortalActivate();
        this.ui.showToast("Exit Portal unlocked!", "good");
      });

      if (portal.update(this.elapsed, this.player, this.dimensionManager.active)) {
        this._completeLevel();
      }

      const activePrompt = this.levelRuntime.prompts.find(
        (p) => this.player.x >= p.minX && this.player.x <= p.maxX
      );
      this.ui.setPrompt(activePrompt ? activePrompt.text : null);
    }

    this.vfx.update(dt);
    return input;
  }

  _loop(now) {
    this._rafId = requestAnimationFrame(this._loop);

    const rawDt = Math.min((now - this._lastFrame) / 1000, GAME_CONFIG.maxFrameDt);
    this._lastFrame = now;

    let latestInput = null;
    if (this.mode === "playing") {
      if (this._hitStopTimer > 0) {
        // Brief freeze-frame for impact; keeps rendering but pauses simulation.
        this._hitStopTimer = Math.max(0, this._hitStopTimer - rawDt);
      } else {
        this._accumulator += rawDt;
        while (this._accumulator >= GAME_CONFIG.fixedDt) {
          latestInput = this._stepSimulation(GAME_CONFIG.fixedDt);
          this._accumulator -= GAME_CONFIG.fixedDt;
        }
      }
    } else if (this.mode === "paused") {
      const pauseCheck = this.input.sample();
      if (pauseCheck.pause) {
        this.togglePause();
      }
    } else {
      this.elapsed += rawDt;
      if (this.levelRuntime) {
        this.levelRuntime.portal.update(this.elapsed, this.player, this.dimensionManager.active);
      }
    }

    const solids = this.dimensionManager.getActiveSolids();
    const shadowY = this.player.getShadowFloorY(solids);
    this.playerView.update(rawDt, this.elapsed, this.player, this.player.state.current, shadowY);

    this.sceneManager.update(
      rawDt,
      this.elapsed,
      this.player,
      latestInput,
      solids,
      this.saveManager.getSettings().reducedMotion
    );
    this.sceneManager.render();
  }

  dispose() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    this.input.dispose();
    this.audio.dispose();
    this.ui.dispose();
    this.playerView.dispose(this.sceneManager.scene);
    this.sceneManager.dispose();
  }
}
