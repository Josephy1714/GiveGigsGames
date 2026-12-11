import * as THREE from "three";
import { loadJayCharacter } from "./jay-character.js";

const JAY_URL = new URL("../../assets/3d/jay/jay-unified.glb", import.meta.url).href;

export async function createSplashRunner({ mount, onReady = () => {}, onError = () => {} } = {}) {
  if (!mount) throw new TypeError("Splash runner mount is required.");
  let disposed = false;
  let raf = 0;
  let last = 0;
  let rig = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 40);
  camera.position.set(0, 1.08, 4.25);
  camera.lookAt(0, 1.02, 0);
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(mount.clientWidth || 480, mount.clientHeight || 560);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf4ead8, 0x344c3d, 2.15));
  const key = new THREE.DirectionalLight(0xffdfb1, 3.1);
  key.position.set(-3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.00025;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9bb9b0, 1.35);
  rim.position.set(3, 3, -4);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 64),
    new THREE.MeshBasicMaterial({ color: 0x18251d, transparent: true, opacity: 0.58, depthWrite: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.scale.set(1.08, 0.48, 1);
  floor.position.y = 0.012;
  scene.add(floor);

  const resize = () => {
    if (disposed) return;
    const width = Math.max(1, mount.clientWidth || 480);
    const height = Math.max(1, mount.clientHeight || 560);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  };
  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  if (observer) observer.observe(mount);
  else window.addEventListener("resize", resize);

  try {
    rig = await loadJayCharacter({
      url: JAY_URL,
      scene,
      targetHeight: 2.12,
      strictClips: false,
      fadeSeconds: 0.12
    });
    if (disposed) {
      rig.dispose();
      return Object.freeze({ dispose() {} });
    }
    if (!rig.availableClips.includes("run")) {
      throw new Error("Jay's GLB does not contain a usable authored running animation.");
    }
    rig.root.position.set(0, 0, 0);
    rig.root.rotation.set(0, 0, 0);
    const run = rig.play("run", { fadeSeconds: 0.08, timeScale: 1.04 });
    if (!run.ok) throw new Error("Jay's running animation could not start: " + run.reason);
    mount.dataset.jaySplashAnimation = "run";
    mount.dataset.jaySplashClips = rig.availableClips.join(",");
    mount.dataset.jaySplashReady = "true";
    window.SemesterSplashRunnerDiagnostics = {
      ready: true,
      animation: "run",
      clips: [...rig.availableClips],
      height: rig.fit?.bounds?.max?.y ?? null
    };
    onReady({ clips: rig.availableClips, animation: "run" });
    window.dispatchEvent(new CustomEvent("ss-splash-runner-ready", {
      detail: { clips: rig.availableClips, animation: "run" }
    }));
  } catch (error) {
    mount.dataset.jaySplashReady = "false";
    window.SemesterSplashRunnerDiagnostics = { ready: false, error: error.message };
    onError(error);
    window.dispatchEvent(new CustomEvent("ss-splash-runner-error", { detail: { message: error.message } }));
    throw error;
  }

  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    rig?.update(dt);
    renderer.render(scene, camera);
  }
  last = performance.now();
  raf = requestAnimationFrame(frame);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    observer?.disconnect();
    if (!observer) window.removeEventListener("resize", resize);
    rig?.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    mount.dataset.jaySplashDisposed = "true";
  }
  return Object.freeze({ dispose, get clips() { return rig?.availableClips ?? []; } });
}
