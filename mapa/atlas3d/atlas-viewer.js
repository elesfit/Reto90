// Visor del Atlas muscular 3D (adaptado de viewer.js del paquete del Atlas).
// Se importa solo al abrir Anatomía. Todo se sirve desde esta carpeta: sin CDN.
import * as T from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { DRACOLoader } from "./vendor/DRACOLoader.js";
import { OrbitControls } from "./vendor/OrbitControls.js";

export const COLORS = Object.freeze({ body: "#8c8c93", primary: "#E6454D", secondary: "#8f2f35" });

export function webglAvailable(doc = document) {
  try {
    const canvas = doc.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch { return false; }
}

/**
 * Crea el visor dentro de `stage`. Rechaza la promesa si WebGL, el modelo o
 * el decodificador no cargan: quien llama muestra el WebP alternativo.
 */
export async function createAtlasViewer(stage, { base = new URL("./", import.meta.url), onPick = () => {} } = {}) {
  if (!webglAvailable(stage.ownerDocument)) throw new Error("WebGL no disponible");
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.domElement.setAttribute("aria-hidden", "true");
  const camera = new T.PerspectiveCamera(32, 1, 0.025, 100);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xf7f5ff, 0x8a8a95, 2.1));
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 4); scene.add(key);
  const fill = new T.DirectionalLight(0xcbd5ff, 1.4); fill.position.set(-2, 2, -4); scene.add(fill);

  const decoder = new DRACOLoader().setDecoderPath(new URL("./draco/", base).href);
  decoder.setWorkerLimit(2);
  let gltf;
  try {
    gltf = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(new URL("./ELESFIT_Atlas_Muscular_3D.glb", base).href);
  } catch (error) { renderer.dispose(); decoder.dispose(); throw error; }
  decoder.dispose();
  const model = gltf.scene;
  scene.add(model);
  stage.prepend(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = false;
  const center = new T.Vector3(), dims = new T.Vector3();
  const box = new T.Box3().setFromObject(model); box.getCenter(center); box.getSize(dims);
  controls.target.copy(center);
  let distance = 1;
  const render = () => renderer.render(scene, camera);
  const fit = () => {
    distance = 1.12 * Math.max(dims.y, dims.x / Math.max(camera.aspect, 0.4)) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
    controls.minDistance = 0.3 * distance; controls.maxDistance = 2.1 * distance;
  };
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return; // vista oculta
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); render();
  };
  const observer = new ResizeObserver(size); observer.observe(stage);
  controls.addEventListener("change", render);

  // Cuerpo gris uniforme; los grupos se pintan con dos materiales compartidos.
  const body = new T.MeshStandardMaterial({ color: COLORS.body, roughness: 0.85, metalness: 0 });
  const hot = new T.MeshStandardMaterial({ color: COLORS.primary, roughness: 0.75, metalness: 0 });
  const warm = new T.MeshStandardMaterial({ color: COLORS.secondary, roughness: 0.8, metalness: 0 });
  const selectable = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.material = body;
    if (typeof o.userData?.group === "string" && o.userData.groupEs) selectable.push(o);
  });

  let side = 1;
  const view = (next) => {
    side = next === "back" ? -1 : 1;
    camera.position.copy(center).add(new T.Vector3(0, 0, distance * side));
    controls.update(); render();
  };
  const zoom = (factor) => {
    const offset = camera.position.clone().sub(controls.target);
    const length = T.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(offset.setLength(length));
    controls.update(); render();
  };
  const paint = ({ primary = [], secondary = [] } = {}) => {
    const p = new Set(primary), s = new Set(secondary);
    for (const o of selectable) o.material = p.has(o.userData.group) ? hot : s.has(o.userData.group) ? warm : body;
    stage.dataset.highlight = [...p].join(",");
    stage.dataset.secondary = [...s].join(",");
    render();
  };

  const ray = new T.Raycaster(), pointer = new T.Vector2(), surface = renderer.domElement;
  let start = null;
  surface.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
  surface.addEventListener("pointerup", (e) => {
    if (!start || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 9) return;
    const rect = surface.getBoundingClientRect();
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObject(model, true)[0];
    onPick(hit?.object.userData?.groupEs ? hit.object.userData.group : null);
  });

  // Dirección de pantalla de un grupo, para pruebas y accesibilidad.
  const screenPoint = (group) => {
    const meshes = selectable.filter((o) => o.userData.group === group);
    if (!meshes.length) return null;
    const b = new T.Box3(); for (const o of meshes) b.expandByObject(o);
    const c = b.getCenter(new T.Vector3()).project(camera);
    const rect = surface.getBoundingClientRect();
    return { x: rect.left + (c.x + 1) / 2 * rect.width, y: rect.top + (1 - c.y) / 2 * rect.height };
  };

  size(); view("front");
  stage.dataset.selectable = String(selectable.length);
  return Object.freeze({
    view, zoom, paint, screenPoint, render,
    get side() { return side > 0 ? "front" : "back"; },
    groups: Object.freeze([...new Set(selectable.map((o) => o.userData.group))]),
  });
}
