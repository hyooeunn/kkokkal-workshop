import { describe, expect, it } from "vitest";
import { createRng, pick, randomInt } from "../src";

const take = (rng: () => number, n: number) => Array.from({ length: n }, () => rng());

describe("createRng", () => {
  it("시드가 같으면 같은 수열을 낸다", () => {
    expect(take(createRng(42), 20)).toEqual(take(createRng(42), 20));
  });

  it("시드가 다르면 다른 수열을 낸다", () => {
    expect(take(createRng(1), 5)).not.toEqual(take(createRng(2), 5));
  });

  it("값은 항상 0 이상 1 미만이다", () => {
    for (const value of take(createRng(7), 10_000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("randomInt", () => {
  it("0 이상 max 미만의 정수를 낸다", () => {
    const rng = createRng(3);
    for (let i = 0; i < 1_000; i++) {
      const n = randomInt(rng, 5);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(5);
    }
  });
});

describe("pick", () => {
  it("빈 배열이면 undefined", () => {
    expect(pick(createRng(1), [])).toBeUndefined();
  });

  it("같은 시드면 같은 항목을 고른다", () => {
    const items = ["인형", "책", "게임기", "양말"] as const;
    expect(pick(createRng(9), items)).toBe(pick(createRng(9), items));
  });
});
