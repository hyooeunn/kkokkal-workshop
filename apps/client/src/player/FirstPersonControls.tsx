import { distanceToRect, rectAround, slideMove } from "@kkokkal/shared";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { NEAR_DISTANCE, OBSTACLES, PLAYER, ROOM, STATIONS, type StationId } from "../scene/layout";

type Props = {
  onLockChange: (locked: boolean) => void; // 마우스 잠금(=조작 중) 여부. 바뀔 때만 부른다
  onNearStation: (station: StationId | null) => void; // 가까운 작업대. 바뀔 때만 부른다
};

const MOUSE_SENSITIVITY = 0.0022; // 라디안 / 픽셀
const PITCH_LIMIT = 1.4; // 위아래로 볼 수 있는 한계 (라디안)
const BOB_SPEED = 9; // 걸을 때 고개가 흔들리는 빠르기
const BOB_HEIGHT = 0.03; // 흔들림 높이 (미터)

const FORWARD = ["KeyW", "ArrowUp"];
const BACK = ["KeyS", "ArrowDown"];
const LEFT = ["KeyA", "ArrowLeft"];
const RIGHT = ["KeyD", "ArrowRight"];

const stationRects = (Object.keys(STATIONS) as StationId[]).map((id) => ({
  id,
  rect: rectAround(STATIONS[id].center, STATIONS[id].size),
}));

// 캔버스를 클릭하면 마우스가 잠기고(포인터 락), WASD/화살표로 걷고 마우스로 둘러본다. Esc 로 멈춘다.
// 매 프레임 바뀌는 값은 전부 ref 로 들고, 화면 UI 에 알릴 것만 바뀔 때 콜백으로 올린다.
export function FirstPersonControls({ onLockChange, onNearStation }: Props) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);

  const keys = useRef(new Set<string>());
  const look = useRef({ yaw: 0, pitch: 0 });
  const position = useRef({ ...PLAYER.start });
  const bob = useRef(0);
  const near = useRef<StationId | null>(null);

  useEffect(() => {
    const locked = () => document.pointerLockElement === canvas;

    const onClick = () => {
      if (!locked()) canvas.requestPointerLock();
    };
    const onPointerLockChange = () => {
      if (!locked()) keys.current.clear(); // 멈추면 누르고 있던 키도 놓은 것으로
      onLockChange(locked());
    };
    const onMouseMove = (event: MouseEvent) => {
      if (!locked()) return;
      look.current.yaw -= event.movementX * MOUSE_SENSITIVITY;
      look.current.pitch = Math.max(
        -PITCH_LIMIT,
        Math.min(PITCH_LIMIT, look.current.pitch - event.movementY * MOUSE_SENSITIVITY),
      );
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!locked()) return;
      keys.current.add(event.code);
      if (event.code.startsWith("Arrow")) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code);

    canvas.addEventListener("click", onClick);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    document.addEventListener("mousemove", onMouseMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      canvas.removeEventListener("click", onClick);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      document.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [canvas, onLockChange]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const pressed = (codes: string[]) => codes.some((code) => keys.current.has(code));
    const forward = (pressed(FORWARD) ? 1 : 0) - (pressed(BACK) ? 1 : 0);
    const strafe = (pressed(RIGHT) ? 1 : 0) - (pressed(LEFT) ? 1 : 0);
    const { yaw, pitch } = look.current;

    // 바라보는 방향 기준으로 앞(-z)·오른쪽(+x)을 바닥 평면에 펼친다. 대각선도 같은 속도가 되게 길이를 맞춘다.
    let dx = 0;
    let dz = 0;
    const moving = forward !== 0 || strafe !== 0;
    if (moving) {
      const length = Math.hypot(forward, strafe);
      const step = (PLAYER.speed * dt) / length;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      dx = (-sin * forward + cos * strafe) * step;
      dz = (-cos * forward - sin * strafe) * step;
    }
    position.current = slideMove(position.current, { x: dx, z: dz }, ROOM.bounds, OBSTACLES, PLAYER.radius);

    // 걸을 때만 고개가 살짝 흔들리고, 멈추면 천천히 가라앉는다
    bob.current = moving ? bob.current + dt * BOB_SPEED : bob.current * Math.max(0, 1 - dt * 10);
    const bobOffset = Math.abs(Math.sin(bob.current)) * BOB_HEIGHT;

    camera.position.set(position.current.x, PLAYER.eyeHeight + bobOffset, position.current.z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");

    // 가장 가까운 작업대가 바뀌었을 때만 화면에 알린다
    let nearest: StationId | null = null;
    let best = NEAR_DISTANCE;
    for (const { id, rect } of stationRects) {
      const distance = distanceToRect(position.current, rect);
      if (distance <= best) {
        best = distance;
        nearest = id;
      }
    }
    if (nearest !== near.current) {
      near.current = nearest;
      onNearStation(nearest);
    }
  });

  return null;
}
