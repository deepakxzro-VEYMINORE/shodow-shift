export const Dimension = Object.freeze({
  BOTH: "both",
  LIGHT: "light",
  SHADOW: "shadow"
});

export const GraphicsQuality = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high"
});

export const GAME_CONFIG = {
  title: "INVICTUS — SHADOW SHIFT",
  studio: "INVICTUS",
  version: "3.0.0",
  fixedDt: 1 / 60,
  maxFrameDt: 0.05,
  hitStop: {
    hurt: 0.07,
    stomp: 0.045,
    enemyDefeat: 0.085
  },

  player: {
    width: 0.68,
    height: 1.52,
    depth: 0.68,
    walkSpeed: 5.2,
    runSpeed: 7.9,
    groundAccel: 44.0,
    groundDecel: 40.0,
    airAccel: 28.0,
    airDecel: 10.0,
    gravity: -26.0,
    maxFallSpeed: -20.0,
    jumpVelocity: 10.4,
    doubleJumpVelocity: 9.2,
    jumpCutMultiplier: 0.54,
    coyoteTime: 0.12,
    jumpBufferTime: 0.13,
    maxHealth: 3,
    invulnTime: 1.1,
    respawnDelay: 0.7
  },

  camera: {
    minDistance: 6.5,
    maxDistance: 14.5,
    defaultDistance: 10.2,
    defaultPitch: 0.44,
    minPitch: 0.18,
    maxPitch: 0.92,
    lookOffsetY: 1.15,
    smoothSpeed: 8.5,
    fov: 50,
    runFovBoost: 4.5,
    shiftFovPulse: 5.5
  },

  colors: {
    light: {
      main: 0x66eaff,
      mainHex: "#66EAFF",
      secondary: 0x17485b,
      secondaryHex: "#17485B",
      highlight: 0xd8f5ff,
      neutral: 0x34415f,
      skyTop: 0x0b2239,
      skyBottom: 0x1c516b,
      fog: 0x13384f,
      ambient: 0x9be8ff,
      keyLight: 0xeafcff,
      rimLight: 0x45d6ff
    },
    shadow: {
      main: 0xb77bff,
      mainHex: "#B77BFF",
      secondary: 0x38204f,
      secondaryHex: "#38204F",
      highlight: 0xe0a0ff,
      neutral: 0x171326,
      skyTop: 0x070412,
      skyBottom: 0x26123e,
      fog: 0x140924,
      ambient: 0xa474f0,
      keyLight: 0xead4ff,
      rimLight: 0xc26bff
    },
    both: {
      stone: 0x2f3b52,
      stoneDark: 0x1c2436,
      trim: 0xcbd5e1,
      accent: 0xf4d58d
    },
    danger: 0xff4d6d,
    switchActive: 0x4ef2b2,
    switchIdle: 0xffb74d,
    portal: 0xfff3b0,
    portalLocked: 0x64748b
  },

  qualityPresets: {
    low: {
      maxDpr: 1.0,
      minDpr: 0.7,
      adaptiveResolution: true,
      shadows: false,
      shadowMapSize: 512,
      particleScale: 0.45,
      bgRuins: 10,
      antialias: false,
      bloom: { enabled: false, strength: 0, radius: 0.5, threshold: 0.8 }
    },
    medium: {
      maxDpr: 1.5,
      minDpr: 0.85,
      adaptiveResolution: true,
      shadows: true,
      shadowMapSize: 1024,
      particleScale: 0.8,
      bgRuins: 18,
      antialias: true,
      bloom: { enabled: true, strength: 0.28, radius: 0.55, threshold: 0.72 }
    },
    high: {
      maxDpr: 2.0,
      minDpr: 1.0,
      adaptiveResolution: true,
      shadows: true,
      shadowMapSize: 2048,
      particleScale: 1.0,
      bgRuins: 28,
      antialias: true,
      bloom: { enabled: true, strength: 0.5, radius: 0.62, threshold: 0.66 }
    }
  }
};
