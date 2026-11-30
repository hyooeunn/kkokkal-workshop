import "./style.css";
import {
  BoxGeometry,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  WebGLRenderer,
} from "three";
import { palette } from "./palette";
import { pixelTexture } from "./pixel-texture";

// 초기 세팅 확인용 장면: 픽셀 렌더링 파이프라인이 도는지만 본다.
// 실제 작업장 방은 1주차 작업에서 이 자리를 갈아 끼운다.

// 화면 한 도트가 실제 화면 몇 픽셀인지. 실제로 보면서 정한다 (pixel-look 스킬).
const PIXEL_SIZE = 3;

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app 요소를 찾을 수 없다");

const renderer = new WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
app.append(renderer.domElement);

const scene = new Scene();
renderer.setClearColor(palette.night);

// 엘프 눈높이에서 바라본다.
const camera = new PerspectiveCamera(70, 1, 0.1, 100);
camera.position.set(0, 1.4, 1.5);
camera.lookAt(0, 0.6, -1.5);

scene.add(new HemisphereLight(palette.cream, palette.bark, 1.6));
const fireplaceGlow = new PointLight(palette.ribbon, 6, 8);
fireplaceGlow.position.set(1.5, 1.8, -0.5);
scene.add(fireplaceGlow);

// 바닥: 체크무늬 타일을 반복한다.
const floorTexture = pixelTexture(16, (x, y) => ((x < 8) !== (y < 8) ? "oat" : "cream"));
floorTexture.repeat.set(10, 10);
const floor = new Mesh(new PlaneGeometry(20, 20), new MeshLambertMaterial({ map: floorTexture }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// 나무 상자: 짙은 테두리 + 나뭇결 줄.
const crateTexture = pixelTexture(16, (x, y) => {
  if (x === 0 || y === 0 || x === 15 || y === 15) return "bark";
  return y % 5 === 0 ? "bark" : "wood";
});
const crate = new Mesh(new BoxGeometry(0.7, 0.7, 0.7), new MeshLambertMaterial({ map: crateTexture }));
crate.position.set(0, 0.35, -1.5);
scene.add(crate);

function resize() {
  const width = app?.clientWidth ?? window.innerWidth;
  const height = app?.clientHeight ?? window.innerHeight;
  // 낮은 해상도로 그리고, CSS 로 화면 크기에 맞춰 늘린다 (style.css 의 image-rendering: pixelated).
  renderer.setSize(Math.ceil(width / PIXEL_SIZE), Math.ceil(height / PIXEL_SIZE), false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

let last: number | undefined;
let elapsed = 0;
renderer.setAnimationLoop((time) => {
  // 움직임은 프레임 수가 아니라 dt(초) 로 계산한다. 탭을 오래 비웠다 돌아와도 튀지 않게 상한을 둔다.
  const dt = last === undefined ? 0 : Math.min((time - last) / 1000, 0.1);
  last = time;
  elapsed += dt;
  crate.rotation.y += dt * 0.6;
  crate.position.y = 0.35 + Math.sin(elapsed * 2) * 0.03;
  renderer.render(scene, camera);
});

// 개발 중 파일을 고쳐 다시 불러올 때 이전 장면을 정리한다.
import.meta.hot?.dispose(() => {
  renderer.setAnimationLoop(null);
  window.removeEventListener("resize", resize);
  for (const mesh of [floor, crate]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  floorTexture.dispose();
  crateTexture.dispose();
  renderer.dispose();
  renderer.domElement.remove();
});
