import { type Rect, rectAround, type Vec2 } from "@kkokkal/shared";

// 작업장 배치. 단위는 미터, 바닥 평면 기준 (x: 왼쪽→오른쪽, z: 안쪽(-)→입구(+)).
// 방을 그리는 코드와 충돌 처리가 이 값 하나를 같이 쓴다.

export const ROOM = {
  bounds: { minX: -5, maxX: 5, minZ: -8, maxZ: 4 } satisfies Rect,
  height: 3.2,
};

export const PLAYER = {
  start: { x: 0, z: 2.5 } satisfies Vec2,
  eyeHeight: 1.4,
  radius: 0.3,
  speed: 2.2, // 미터/초
};

export type StationId = "letters" | "wrapping" | "sleigh";

type Furniture = {
  center: Vec2;
  size: Vec2; // 바닥에서 차지하는 가로(x) · 세로(z)
  height: number;
};

// 작업대: 가까이 가면 화면에 이름이 뜬다. 실제 미니게임은 다음 단계에서 붙인다.
export const STATIONS: Record<StationId, Furniture & { name: string }> = {
  letters: { name: "편지 책상", center: { x: -3.9, z: -2.5 }, size: { x: 1.0, z: 2.0 }, height: 0.8 },
  wrapping: { name: "포장대", center: { x: 0, z: -4.6 }, size: { x: 2.2, z: 1.0 }, height: 0.85 },
  sleigh: { name: "썰매 차고", center: { x: 3.3, z: -6.0 }, size: { x: 1.6, z: 2.6 }, height: 0.9 },
};

export const FIREPLACE: Furniture = { center: { x: 4.7, z: -1.0 }, size: { x: 0.6, z: 1.6 }, height: 1.4 };

// 창문: 안쪽 벽(z = minZ) 가운데
export const WINDOW = { center: { x: -1.5, y: 1.8 }, width: 1.6, height: 1.1 };

// 걸어서 지나갈 수 없는 것들
export const OBSTACLES: readonly Rect[] = [
  ...Object.values(STATIONS).map((s) => rectAround(s.center, s.size)),
  rectAround(FIREPLACE.center, FIREPLACE.size),
];

// 이 거리 안에 들어오면 "근처"로 본다
export const NEAR_DISTANCE = 0.9;
