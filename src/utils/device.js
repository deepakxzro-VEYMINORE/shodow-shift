/**
 * Safe device capability heuristics used to pick sensible first-run defaults.
 * Never throws when running in Node/test environments without `window` or `navigator`.
 */
export function detectDeviceProfile(env = typeof window !== "undefined" ? window : null) {
  const nav = env?.navigator || (typeof navigator !== "undefined" ? navigator : null);
  const matchMedia = env?.matchMedia ? env.matchMedia.bind(env) : null;

  const coarsePointer = Boolean(matchMedia && matchMedia("(pointer: coarse)").matches);
  const isTouch = Boolean(coarsePointer || (nav && nav.maxTouchPoints > 0));
  const cores = Number(nav?.hardwareConcurrency || 4);
  const memory = Number(nav?.deviceMemory || 0); // GB when available (Chromium)
  const dpr = Number(env?.devicePixelRatio || 1);
  const reducedMotion = Boolean(matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const saveData = Boolean(nav?.connection?.saveData);

  // Default graphics preset: phones/tablets & low-memory devices start at Low/Medium
  // and can always be raised by the player in Settings. Desktops start at Medium,
  // high-core desktops with HiDPI displays start at High.
  let quality = "medium";
  if (saveData || (isTouch && (cores <= 4 || (memory > 0 && memory <= 4)))) {
    quality = "low";
  } else if (isTouch) {
    quality = "medium";
  } else if (cores >= 8 && dpr >= 1.5) {
    quality = "high";
  }

  return {
    quality,
    isTouch,
    cores,
    memory,
    dpr,
    reducedMotion,
    saveData
  };
}
