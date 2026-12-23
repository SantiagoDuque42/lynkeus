import {
  AmbientLight,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import "./style.css";

// Placeholder scene: proves the toolchain renders. The engine and scene registry replace it.

const MAX_PIXEL_RATIO = 2;

const container = document.querySelector<HTMLDivElement>("#app");
if (!container) throw new Error("Missing #app container");

const renderer = new WebGLRenderer({ antialias: true });
container.append(renderer.domElement);

const scene = new Scene();
scene.background = new Color(0x05070d);

const camera = new PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1, 4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const sphere = new Mesh(new SphereGeometry(1, 64, 32), new MeshStandardMaterial({ color: 0x5b8dd9, roughness: 0.8 }));
scene.add(sphere);

const sun = new DirectionalLight(0xffffff, 3);
sun.position.set(5, 3, 4);
scene.add(sun, new AmbientLight(0xffffff, 0.08));

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
