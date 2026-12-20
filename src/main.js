import "./styles/main.css";
import { Game } from "./core/Game.js";

function isWebGLAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function dismissBootSplash() {
  const splash = document.getElementById("boot-splash");
  if (!splash) return;
  splash.classList.add("is-done");
  window.setTimeout(() => splash.remove(), 600);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener(
    "load",
    () => {
      const swUrl = new URL("sw.js", document.baseURI).href;
      navigator.serviceWorker.register(swUrl, { scope: "./" }).catch(() => {
        // Offline support is progressive enhancement; ignore registration failures.
      });
    },
    { once: true }
  );
}

const container = document.getElementById("game-container");
const uiRoot = document.getElementById("ui-root");

if (!isWebGLAvailable()) {
  uiRoot.innerHTML = `
    <div class="webgl-error">
      <div>
        <h1>WebGL Required</h1>
        <p>INVICTUS — Shadow Shift requires hardware-accelerated WebGL graphics to render its two realities.</p>
      </div>
    </div>
  `;
  const splash = document.getElementById("boot-splash");
  if (splash) splash.classList.add("is-done");
} else {
  try {
    window.__shadowShiftGame = new Game(container, uiRoot);
  } catch (err) {
    uiRoot.innerHTML = `
      <div class="webgl-error">
        <div>
          <h1>Unable to Initialize</h1>
          <p>INVICTUS — Shadow Shift could not start the renderer. Try enabling hardware acceleration or another browser.</p>
        </div>
      </div>
    `;
    console.error(err);
  }
  dismissBootSplash();
  if (import.meta.env.PROD) {
    registerServiceWorker();
  }
}

// Release GPU/audio resources cleanly on hot reload during development.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.__shadowShiftGame?.dispose?.();
    window.__shadowShiftGame = null;
  });
}
