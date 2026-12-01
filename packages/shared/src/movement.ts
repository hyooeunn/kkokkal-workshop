// 바닥 평면(x, z) 위에서 엘프를 움직이는 계산.
// 화면과 상관없는 순수 함수라 싱글에서는 브라우저가, 멀티에서는 서버가 같은 결과를 낸다.
// (멀티에서 서버가 "말이 안 되게 움직인 위치"를 걸러낼 때도 이 함수를 쓴다.)

export type Vec2 = { x: number; z: number };

// 축에 나란한 직사각형 (방 경계, 작업대 같은 장애물)
export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

export function rectAround(center: Vec2, size: Vec2): Rect {
  return {
    minX: center.x - size.x / 2,
    maxX: center.x + size.x / 2,
    minZ: center.z - size.z / 2,
    maxZ: center.z + size.z / 2,
  };
}

function overlaps(x: number, z: number, radius: number, rect: Rect): boolean {
  return x > rect.minX - radius && x < rect.maxX + radius && z > rect.minZ - radius && z < rect.maxZ + radius;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// 반지름 radius 인 엘프를 delta 만큼 움직인다.
// x 축과 z 축을 따로 움직여서, 막히는 축만 멈추고 나머지 축으로는 벽을 따라 미끄러지게 한다.
export function slideMove(from: Vec2, delta: Vec2, bounds: Rect, obstacles: readonly Rect[], radius: number): Vec2 {
  const blocked = (x: number, z: number) => obstacles.some((rect) => overlaps(x, z, radius, rect));

  let x = clamp(from.x + delta.x, bounds.minX + radius, bounds.maxX - radius);
  if (blocked(x, from.z)) x = from.x;

  let z = clamp(from.z + delta.z, bounds.minZ + radius, bounds.maxZ - radius);
  if (blocked(x, z)) z = from.z;

  return { x, z };
}

// 점에서 직사각형 테두리까지의 거리 (안에 있으면 0)
export function distanceToRect(point: Vec2, rect: Rect): number {
  const dx = Math.max(rect.minX - point.x, 0, point.x - rect.maxX);
  const dz = Math.max(rect.minZ - point.z, 0, point.z - rect.maxZ);
  return Math.hypot(dx, dz);
}
