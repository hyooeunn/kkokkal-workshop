import { describe, expect, it } from "vitest";
import { distanceToRect, type Rect, rectAround, slideMove } from "../src";

const room: Rect = { minX: -5, maxX: 5, minZ: -8, maxZ: 4 };
const desk = rectAround({ x: 0, z: -2 }, { x: 2, z: 1 }); // x -1..1, z -2.5..-1.5
const r = 0.3;

describe("slideMove", () => {
  it("막힌 게 없으면 delta 만큼 그대로 움직인다", () => {
    expect(slideMove({ x: 0, z: 2 }, { x: 0.5, z: -0.5 }, room, [desk], r)).toEqual({ x: 0.5, z: 1.5 });
  });

  it("방 경계 밖으로 나가지 않는다 (반지름만큼 안쪽에서 멈춘다)", () => {
    const next = slideMove({ x: 4.5, z: 0 }, { x: 2, z: 0 }, room, [], r);
    expect(next.x).toBeCloseTo(4.7);
  });

  it("작업대 정면으로 걸어가면 멈춘다", () => {
    const from = { x: 0, z: -1.15 }; // 작업대 앞면(z -1.5)에서 반지름 바로 바깥
    const next = slideMove(from, { x: 0, z: -0.2 }, room, [desk], r);
    expect(next).toEqual(from);
  });

  it("작업대에 비스듬히 부딪히면 옆으로 미끄러진다", () => {
    const next = slideMove({ x: 0, z: -1.1 }, { x: 0.2, z: -0.2 }, room, [desk], r);
    expect(next.x).toBeCloseTo(0.2); // 옆으로는 움직이고
    expect(next.z).toBeCloseTo(-1.1); // 앞으로는 막힌다
  });

  it("한 번에 멀리 움직여도 작업대를 뚫고 지나가지 않는다", () => {
    const next = slideMove({ x: 0, z: -1 }, { x: 0, z: -2 }, room, [desk], r);
    expect(next.z).toBeGreaterThanOrEqual(desk.maxZ + r - 1e-9); // 작업대 앞에서 멈춘다
  });

  it("어떤 입력이 와도 장애물 안으로 들어가지 않는다", () => {
    let pos = { x: -3, z: 0 };
    for (let i = 0; i < 200; i++) {
      pos = slideMove(pos, { x: Math.cos(i) * 0.2, z: Math.sin(i * 1.7) * 0.2 }, room, [desk], r);
      expect(distanceToRect(pos, desk)).toBeGreaterThanOrEqual(r - 1e-9);
    }
  });
});

describe("distanceToRect", () => {
  it("안에 있으면 0, 밖이면 테두리까지 거리", () => {
    expect(distanceToRect({ x: 0, z: -2 }, desk)).toBe(0);
    expect(distanceToRect({ x: 0, z: 0 }, desk)).toBeCloseTo(1.5);
    expect(distanceToRect({ x: 4, z: -2 }, desk)).toBeCloseTo(3);
  });
});
